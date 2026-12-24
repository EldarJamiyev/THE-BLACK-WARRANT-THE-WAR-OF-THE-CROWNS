/**
 * The Black Warrant: The War of the Crowns — Blackthorne Keep Interactive Showcase
 * Pure-2D Canvas2D + Procedural Web Audio Engine (Zero Dependencies, Zero 3D Runtime)
 *
 * Implements:
 * - Engraved 565 km Frontier Survey Gauge preloader
 * - Opening dark frost-pool & "Click to Light the Beacon" atmospheric reveal
 * - 24-frame Cycles-baked Blackthorne Keep turntable with drag orbit & cursor parallax
 * - 3 momentum-guarded scroll-driven camera moves starting from live viewpoint
 * - Playable W/A/D/E Northern Frontier survey with Blender highland flora/props,
 *   gliding raven flocks, mountain eagle, Widow's Notch ruin collision, and
 *   Great Hall Sovereign War-Table interior cockpit with 3 live instruments
 * - Fresh 4th-scroll shrinking champagne-gold oval iris -> Full-screen Sovereign Archive
 *   with curved-glass bow hover, loose particle cursor trail, field notes, and Return to Frontier
 */

import { BlackthorneStage3D } from './scene3d/blackthorne-stage-3d.js';
import { initLocaleFromEnvironment, hydrateDocumentI18n } from './i18n.js';

const ASSET_MANIFEST = {
  heroLit: './assets/showcase/blackthorne-hero-lit.webp',
  heroUnlit: './assets/showcase/blackthorne-hero-unlit.webp',
  turntable: './assets/showcase/blackthorne-turntable-24.webp',
  cockpitFrame: './assets/showcase/great-hall-cockpit-frame.png',
  widowsNotch: './assets/showcase/widows-notch-ruin.webp',
  refFront: './assets/showcase/refs/blackthorne-ref-front.jpg',
  refWest: './assets/showcase/refs/blackthorne-ref-west.jpg',
  refEast: './assets/showcase/refs/blackthorne-ref-east.jpg',
  refRear: './assets/showcase/refs/blackthorne-ref-rear.jpg',
  propPine: './assets/sprites/props/frontier/black-pine-bough.webp',
  propPillar: './assets/sprites/props/frontier/basalt-boundary-pillar.webp',
  propCairn: './assets/sprites/props/frontier/frontier-cairn-cluster.webp',
  propBrazier: './assets/sprites/props/frontier/watch-brazier-heather.webp',
};

const MARQUEE_ITEMS = [
  'House Garamov · 18,240 km² Closed Domain',
  'Blackthorne Keep · Night’s Crown Ridge',
  'The Black Banner · 200 Active / 1,000 Sworn',
  '565 km Surveyed Frontier · 121 Boundary Pillars',
  '387 Stone Cairns · 31 Watch Stations',
  'The Ashen Empire · Aurevannis',
  'The Seven Electors · Four Votes for the High Throne',
  'Eldar Garamov · Warden of the Northern March',
];

const ARCHIVE_ENTRIES = [
  {
    id: 'blackthorne-keep',
    index: 'ENTRY 01 / 04',
    title: 'Blackthorne Keep',
    subtitle: 'Obsidian-dark basalt fortress perched atop Night’s Crown Ridge — permanent sovereign seat of House Garamov.',
    image: './assets/showcase/refs/blackthorne-ref-front.jpg',
    emblemCaption: 'Obsidian Seat',
    emblemSvg: `<svg viewBox="0 0 120 120" fill="none" stroke="#d4b36e" stroke-width="2" aria-hidden="true">
      <polygon points="60,14 72,38 48,38" fill="rgba(212,179,110,0.14)"/>
      <rect x="48" y="38" width="24" height="54" fill="rgba(212,179,110,0.08)"/>
      <rect x="26" y="54" width="22" height="38"/>
      <rect x="72" y="54" width="22" height="38"/>
      <polygon points="37,38 48,54 26,54"/>
      <polygon points="83,38 94,54 72,54"/>
      <path d="M54 92 V74 A6 6 0 0 1 66 74 V92" stroke="#ebd8a8"/>
      <line x1="16" y1="92" x2="104" y2="92" stroke="rgba(235,216,168,0.55)"/>
    </svg>`,
    note: 'Surveyed at the crown of the 18,240 km² Garamov Domain, Blackthorne Keep anchors a 565-kilometer closed highland frontier. Its twin gatehouse drum towers, dark slate spires, and iron watch braziers hold the approaches where the 200-strong active central cadre of the Black Banner stands watch on Dawn Watch, Campaign Day 1.',
  },
  {
    id: 'great-hall-war-table',
    index: 'ENTRY 02 / 04',
    title: 'The Sovereign Great Hall',
    subtitle: 'Carved oak war-table and triple Gothic lancets overlooking the northern approaches of Night’s Crown.',
    image: './assets/showcase/blackthorne-hero-lit.webp',
    emblemCaption: 'Sovereign Council',
    emblemSvg: `<svg viewBox="0 0 120 120" fill="none" stroke="#d4b36e" stroke-width="2" aria-hidden="true">
      <circle cx="60" cy="60" r="40" stroke-dasharray="4 4" stroke="rgba(212,179,110,0.5)"/>
      <circle cx="60" cy="60" r="26" fill="rgba(212,179,110,0.08)"/>
      <polygon points="60,22 65,60 60,54 55,60" fill="#e28d3b" stroke="none"/>
      <polygon points="60,98 65,60 60,66 55,60" fill="#a49f94" stroke="none"/>
      <circle cx="60" cy="60" r="5" fill="#ebd8a8"/>
      <path d="M36 98 H84" stroke="rgba(235,216,168,0.6)"/>
    </svg>`,
    note: 'From the Sovereign Great Hall, Eldar Garamov commands dispatches, survey bearings, and watch-station braziers across thirty-one highland posts. Every decree issued at the carved oak war-table propagates directly to garrisons, supply corridors, and diplomatic envoys across the Seven Empires.',
  },
  {
    id: 'living-frontier',
    index: 'ENTRY 03 / 04',
    title: 'The Living Frontier',
    subtitle: '121 numbered basalt boundary pillars, 387 stone cairns, wind-bent black pine, and frost heather.',
    image: './assets/showcase/refs/blackthorne-ref-west.jpg',
    emblemCaption: '565 km March',
    emblemSvg: `<svg viewBox="0 0 120 120" fill="none" stroke="#d4b36e" stroke-width="2" aria-hidden="true">
      <polygon points="60,18 70,32 68,94 52,94 50,32" fill="rgba(212,179,110,0.1)"/>
      <rect x="44" y="94" width="32" height="8"/>
      <path d="M22 86 Q40 62 50 74" stroke="#8cb59b"/>
      <path d="M98 86 Q80 62 70 74" stroke="#9e82b4"/>
      <path d="M30 34 Q42 26 50 32 Q58 26 70 34" stroke="#ebd8a8" stroke-width="1.5"/>
    </svg>`,
    note: 'Beyond the curtain wall, the northern march is measured stone by stone. One hundred twenty-one engraved basalt pillars and three hundred eighty-seven ridge cairns trace the winter border through wind-bent black pines and muted frost heather, watched overhead by northern ravens and ridge eagles.',
  },
  {
    id: 'widows-notch',
    index: 'ENTRY 04 / 04',
    title: 'Widow’s Notch',
    subtitle: 'Shattered stone viaduct and condemned iron seal-gate guarding the gorge road north of Blackthorne.',
    image: './assets/showcase/widows-notch-ruin.webp',
    emblemCaption: 'Condemned Pass',
    emblemSvg: `<svg viewBox="0 0 120 120" fill="none" stroke="#d4b36e" stroke-width="2" aria-hidden="true">
      <path d="M18 92 V42 H44 L54 60" fill="rgba(212,179,110,0.08)"/>
      <path d="M102 92 V48 H76 L66 62" fill="rgba(212,179,110,0.08)"/>
      <rect x="52" y="72" width="8" height="8" transform="rotate(14 56 76)"/>
      <rect x="64" y="78" width="7" height="7" transform="rotate(-18 67 81)"/>
      <path d="M24 34 L34 24 L42 34" stroke="#e28d3b"/>
      <line x1="14" y1="92" x2="106" y2="92" stroke="rgba(235,216,168,0.45)"/>
    </svg>`,
    note: 'Cut across an ancient basalt chasm, Widow’s Notch was deliberately broken in past border wars so no imperial siege train could force the highland approaches unannounced. In mist and late autumn frost, its fallen masonry and iron seal-gate remain a stark warning to southern claimants.',
  },
];

// Camera stages for the 3 scroll-driven moves:
// turntable has 24 frames (6 cols x 4 rows):
// frame 0 = South Gatehouse front, frame 6 = East flank, frame 12 = North Cliff rear, frame 18 = West flank
const CAMERA_STAGES = [
  { name: 'Hero Approach', angle: 21.5, zoom: 1.0, offsetY: 0.02, pitch: 0 },
  { name: 'Move 1: South Gatehouse', angle: 0.0, zoom: 1.32, offsetY: -0.02, pitch: 0.08 },
  { name: 'Move 2: Battlements & East Flank', angle: 6.0, zoom: 1.22, offsetY: 0.05, pitch: -0.06 },
  { name: 'Move 3: Frontier Survey', angle: 12.0, zoom: 1.08, offsetY: 0.0, pitch: 0 },
];

const LANDMARKS = [
  { x: 0, z: -70, r: 95, title: 'Blackthorne Vale', body: 'Night’s Crown watch stations guard the cold highland approaches below the Keep.' },
  { x: -75, z: -155, r: 95, title: 'Boundary Pillar Row', body: '121 engraved basalt pillars mark the sovereign line of the 565 km closed frontier.' },
  { x: 85, z: -185, r: 95, title: 'Highland Cairn Watch', body: '387 stacked stone cairns and frost-heather braziers guide Black Banner outriders in winter fog.' },
  { x: 24, z: -265, r: 115, title: 'Widow’s Notch — Shattered Viaduct', body: 'Condemned basalt bridge and iron seal-gate broken to deny imperial siege trains the pass.' },
];

/**
 * Procedural Web Audio Engine for Blackthorne Keep Showcase
 * Zero external files required — reliable across offline & localhost environments.
 */
class BeaconAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.windFilter = null;
    this.windGain = null;
    this.hearthGain = null;
    this.droneGain = null;
    this.paceGain = null;
    this.started = false;
    this.muted = false;
    this.interior = false;
    this.archiveMode = false;
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.72;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  startOnBeaconClick() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (this.started) {
      this.playBeaconIgnition();
      return;
    }
    this.started = true;

    // 1. Continuous alpine wind noise buffer through low-pass filter (muffles in Great Hall)
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 2.8;
    }
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 1850;
    this.windFilter.Q.value = 0.7;

    this.windGain = ctx.createGain();
    this.windGain.gain.setValueAtTime(0.001, ctx.currentTime);
    this.windGain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 2.2);

    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    windSrc.start();

    // 2. Quiet Great Hall hearth warmth bed (crossfaded up inside cockpit)
    const hearthOsc = ctx.createOscillator();
    hearthOsc.type = 'triangle';
    hearthOsc.frequency.value = 64;
    const hearthFilter = ctx.createBiquadFilter();
    hearthFilter.type = 'lowpass';
    hearthFilter.frequency.value = 210;
    this.hearthGain = ctx.createGain();
    this.hearthGain.gain.value = 0.0001;
    hearthOsc.connect(hearthFilter);
    hearthFilter.connect(this.hearthGain);
    this.hearthGain.connect(this.master);
    hearthOsc.start();

    // 3. Restrained instrumental northern chordal drone (D2 + A2)
    this.droneGain = ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.droneGain.gain.linearRampToValueAtTime(0.065, ctx.currentTime + 3.0);
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 420;
    this.droneGain.connect(droneFilter);
    droneFilter.connect(this.master);

    [73.42, 110.0, 146.83].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.5 : 0.25;
      osc.connect(g);
      g.connect(this.droneGain);
      osc.start();
    });

    // 4. Speed-coupled outrider breeze / thruster hum
    const paceOsc = ctx.createOscillator();
    paceOsc.type = 'sine';
    paceOsc.frequency.value = 92;
    this.paceGain = ctx.createGain();
    this.paceGain.gain.value = 0.0001;
    paceOsc.connect(this.paceGain);
    this.paceGain.connect(this.master);
    paceOsc.start();

    this.playBeaconIgnition();
  }

  playBeaconIgnition() {
    const ctx = this._ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Tactile iron/flint switch click
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(980, now);
    clickOsc.frequency.exponentialRampToValueAtTime(180, now + 0.06);
    clickGain.gain.setValueAtTime(0.18, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    clickOsc.connect(clickGain);
    clickGain.connect(this.master);
    clickOsc.start(now);
    clickOsc.stop(now + 0.08);

    // Deep northern bronze horn / flame swell
    const hornOsc = ctx.createOscillator();
    const hornFilter = ctx.createBiquadFilter();
    const hornGain = ctx.createGain();
    hornOsc.type = 'sawtooth';
    hornOsc.frequency.setValueAtTime(82.41, now + 0.05);
    hornOsc.frequency.linearRampToValueAtTime(110.0, now + 1.35);
    hornFilter.type = 'lowpass';
    hornFilter.frequency.setValueAtTime(180, now + 0.05);
    hornFilter.frequency.exponentialRampToValueAtTime(720, now + 1.1);
    hornFilter.frequency.exponentialRampToValueAtTime(220, now + 2.6);
    hornGain.gain.setValueAtTime(0.001, now + 0.05);
    hornGain.gain.linearRampToValueAtTime(0.16, now + 0.75);
    hornGain.gain.exponentialRampToValueAtTime(0.001, now + 2.8);
    hornOsc.connect(hornFilter);
    hornFilter.connect(hornGain);
    hornGain.connect(this.master);
    hornOsc.start(now + 0.05);
    hornOsc.stop(now + 2.85);
  }

  playCameraMoveWhoosh(panVal = 0) {
    if (!this.started || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135 + panVal * 28, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.85);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, now);
    filter.Q.value = 1.4;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(filter);
    filter.connect(gain);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.8, Math.min(0.8, panVal)), now);
      gain.connect(panner);
      panner.connect(this.master);
    } else {
      gain.connect(this.master);
    }
    osc.start(now);
    osc.stop(now + 0.95);
  }

  playSwitchTick(isOn = true) {
    if (!this.started || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isOn ? 620 : 390, now);
    osc.frequency.exponentialRampToValueAtTime(isOn ? 940 : 210, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  setInteriorMix(isInterior) {
    this.interior = !!isInterior;
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    const windCutoff = this.archiveMode ? 320 : (this.interior ? 390 : 1950);
    const windVol = this.archiveMode ? 0.045 : (this.interior ? 0.075 : 0.18);
    const hearthVol = this.archiveMode ? 0.025 : (this.interior ? 0.095 : 0.0005);
    this.windFilter.frequency.cancelScheduledValues(now);
    this.windFilter.frequency.setTargetAtTime(windCutoff, now, 0.25);
    this.windGain.gain.cancelScheduledValues(now);
    this.windGain.gain.setTargetAtTime(windVol, now, 0.25);
    this.hearthGain.gain.cancelScheduledValues(now);
    this.hearthGain.gain.setTargetAtTime(hearthVol, now, 0.25);
  }

  setArchiveMix(inArchive) {
    this.archiveMode = !!inArchive;
    this.setInteriorMix(this.interior);
  }

  updateSpeedHum(speedNorm) {
    if (!this.started || !this.ctx || !this.paceGain) return;
    const now = this.ctx.currentTime;
    const target = this.archiveMode ? 0.0001 : Math.max(0.0001, speedNorm * 0.055);
    this.paceGain.gain.setTargetAtTime(target, now, 0.12);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }
}

/**
 * Main Showcase Application Controller
 */
class BlackthorneShowcaseApp {
  constructor() {
    this.canvas3d = document.getElementById('showcase3dCanvas');
    this.stage3d = null;
    try {
      if (this.canvas3d) {
        this.stage3d = new BlackthorneStage3D(this.canvas3d);
      }
    } catch {
      this.stage3d = null; // Graceful Pure-2D fallback if WebGL2 is unavailable
    }

    this.canvas = document.getElementById('showcaseCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.irisCanvas = document.getElementById('irisCanvas');
    this.irisCtx = this.irisCanvas.getContext('2d');
    this.particleCanvas = document.getElementById('archiveParticleCanvas');
    this.particleCtx = this.particleCanvas.getContext('2d');

    this.audio = new BeaconAudioEngine();
    this.images = {};
    this.loadedCount = 0;
    this.totalAssets = Object.keys(ASSET_MANIFEST).length;

    // Core interaction state
    this.beaconLit = false;
    this.beaconGlow = 0; // 0..1 smooth reveal
    this.beaconsActive = true; // Cockpit brazier switch
    this.stage = 0; // 0=Hero, 1=Move1, 2=Move2, 3=Move3/Playable Frontier
    this.stageSettledAt = 0;
    this.lastWheelAt = 0;
    this.lastArchiveGestureAt = 0;

    // Smooth camera interpolation (starts from current user angle/zoom on every move)
    this.cam = {
      angle: 21.5,
      zoom: 1.0,
      offsetY: 0.02,
      pitch: 0,
      targetAngle: 21.5,
      targetZoom: 1.0,
      targetOffsetY: 0.02,
      targetPitch: 0,
      dragging: false,
      dragLastX: 0,
      dragLastY: 0,
      parallaxX: 0,
      parallaxY: 0,
      targetParallaxX: 0,
      targetParallaxY: 0,
    };

    // Playable Frontier Survey state (preserved across Archive Return to Frontier!)
    this.explore = {
      blend: 0, // 0 = turntable keep, 1 = open frontier world
      x: 0,
      z: 0,
      heading: 0, // radians, 0 = North (-Z)
      speed: 0,
      maxSpeed: 64,
      cockpit: false,
      cockpitBlend: 0,
      keys: { w: false, a: false, d: false, s: false },
      activeLandmarkId: '',
    };

    // Iris transition state ('closed' | 'closing' | 'open_archive' | 'opening')
    this.iris = {
      state: 'closed',
      progress: 0, // 0 = full frontier visible, 1 = fully closed into archive
    };

    // Archive state
    this.archiveIndex = 0;
    this.archiveParticles = [];
    this.lastCursor = { x: 0, y: 0, t: 0 };
    this.touchStartY = null;

    // Ambient world actors (snow, ravens, mountain eagle, frontier props)
    this.snowMotes = this._initSnowMotes(95);
    this.ravens = this._initRavens(11);
    this.eagle = { x: -0.35, y: 0.24, speed: 0.022, wingPhase: 0 };
    this.frontierProps = this._initFrontierProps();

    this._cacheDom();
    this._buildMarquee();
    this._bindEvents();
    this._resize();
    this._preloadAssets();
    this._renderArchiveEntry(0);

    // Expose read-only diagnostic hook for E2E verification
    window.__bwShowcase = {
      getState: () => ({
        renderMode: this.stage3d ? 'webgl2-3d' : 'canvas-2d',
        modelsLoaded: this.stage3d ? this.stage3d.modelsLoaded : 0,
        beaconLit: this.beaconLit,
        beaconsActive: this.beaconsActive,
        stage: this.stage,
        cockpit: this.explore.cockpit,
        archiveOpen: this.iris.state === 'open_archive' || this.iris.state === 'closing',
        archiveIndex: this.archiveIndex,
        exploreX: Math.round(this.explore.x * 10) / 10,
        exploreZ: Math.round(this.explore.z * 10) / 10,
        headingDeg: Math.round(((this.explore.heading * 180 / Math.PI) % 360 + 360) % 360),
      }),
      goToStage: (s) => this.triggerStageMove(s),
      openArchive: () => this.openSovereignArchive(),
      returnToFrontier: () => this.returnToFrontier(),
    };

    this._lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _cacheDom() {
    this.dom = {
      loader: document.getElementById('bwLoader'),
      gaugeNeedle: document.getElementById('bwGaugeNeedle'),
      loaderReadout: document.getElementById('bwLoaderReadout'),
      btnLightBeacon: document.getElementById('btnLightBeacon'),
      header: document.getElementById('bwHeader'),
      heroCopy: document.getElementById('bwHeroCopy'),
      stageRail: document.getElementById('bwStageRail'),
      stageDots: Array.from(document.querySelectorAll('.bw-stage-dot')),
      marqueeStrip: document.getElementById('bwMarqueeStrip'),
      marqueeTrack: document.getElementById('bwMarqueeTrack'),
      btnExploreKeep: document.getElementById('btnExploreKeep'),
      btnToggleSound: document.getElementById('btnToggleSound'),
      btnFooterSound: document.getElementById('btnFooterSound'),
      btnOpenArchiveNav: document.getElementById('btnOpenArchiveNav'),
      exploreHud: document.getElementById('bwExploreHud'),
      hudSpeed: document.getElementById('hudSpeed'),
      hudBearing: document.getElementById('hudBearing'),
      hudSector: document.getElementById('hudSector'),
      hudViewMode: document.getElementById('hudViewMode'),
      btnScrollToArchiveCue: document.getElementById('btnScrollToArchiveCue'),
      landmarkCaption: document.getElementById('bwLandmarkCaption'),
      captionTitle: document.getElementById('bwCaptionTitle'),
      captionBody: document.getElementById('bwCaptionBody'),
      cockpitInstruments: document.getElementById('bwCockpitInstruments'),
      cockpitSpeedNeedle: document.getElementById('cockpitSpeedNeedle'),
      cockpitSpeedVal: document.getElementById('cockpitSpeedVal'),
      cockpitCompassRose: document.getElementById('cockpitCompassRose'),
      cockpitHeadingLabel: document.getElementById('cockpitHeadingLabel'),
      btnCockpitBeaconSwitch: document.getElementById('btnCockpitBeaconSwitch'),
      cockpitBeaconState: document.getElementById('cockpitBeaconState'),
      archiveOverlay: document.getElementById('bwArchiveOverlay'),
      archiveGrid: document.getElementById('bwArchiveGrid'),
      archiveGlassCard: document.getElementById('archiveGlassCard'),
      archiveCardImg: document.getElementById('archiveCardImg'),
      archiveIndex: document.getElementById('archiveIndex'),
      archiveTitle: document.getElementById('archiveTitle'),
      archiveSub: document.getElementById('archiveSub'),
      archiveEmblemTile: document.getElementById('archiveEmblemTile'),
      archiveEmblemSvg: document.getElementById('archiveEmblemSvg'),
      archiveEmblemCaption: document.getElementById('archiveEmblemCaption'),
      archivePeekPrev: document.getElementById('archivePeekPrev'),
      archivePeekNext: document.getElementById('archivePeekNext'),
      btnViewEntry: document.getElementById('btnViewEntry'),
      btnArchivePrev: document.getElementById('btnArchivePrev'),
      btnArchiveNext: document.getElementById('btnArchiveNext'),
      btnReturnFrontier: document.getElementById('btnReturnFrontier'),
      btnBackToTop: document.getElementById('btnBackToTop'),
      entryModal: document.getElementById('bwEntryModal'),
      entryModalImg: document.getElementById('entryModalImg'),
      entryModalTitle: document.getElementById('entryModalTitle'),
      entryModalNote: document.getElementById('entryModalNote'),
      btnCloseEntryModal: document.getElementById('btnCloseEntryModal'),
    };
  }

  _buildMarquee() {
    const items = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];
    this.dom.marqueeTrack.innerHTML = items.map((label) => (
      `<span class="bw-marquee-item">${label}</span>`
    )).join('');
  }

  _initSnowMotes(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + Math.random() * 2.1,
        vx: -0.008 - Math.random() * 0.022,
        vy: 0.015 + Math.random() * 0.035,
        alpha: 0.2 + Math.random() * 0.55,
      });
    }
    return arr;
  }

  _initRavens(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const flock = i < 6 ? 0 : 1;
      arr.push({
        flock,
        x: (flock === 0 ? 0.25 : 0.72) + (Math.random() - 0.5) * 0.24,
        y: 0.16 + Math.random() * 0.22,
        vx: (flock === 0 ? 0.016 : -0.014) * (0.85 + Math.random() * 0.35),
        phase: Math.random() * Math.PI * 2,
        turnTimer: 2 + Math.random() * 6,
        scale: 0.75 + Math.random() * 0.55,
      });
    }
    return arr;
  }

  _initFrontierProps() {
    // Rich natural patches of all 4 Blender-baked highland assets seated along the frontier route,
    // leaving open snow-drifted road corridors between them and clustering around Widow's Notch.
    const props = [];
    const addPatch = (cx, cz, kind, count, spread, minS, maxS) => {
      for (let i = 0; i < count; i++) {
        const ang = (i / Math.max(1, count)) * Math.PI * 2 + (i * 1.37);
        const rad = spread * (0.25 + ((i * 37) % 100) / 130);
        props.push({
          kind,
          x: cx + Math.cos(ang) * rad,
          z: cz + Math.sin(ang) * rad,
          scale: minS + ((i * 53) % 100) / 100 * (maxS - minS),
          swayPhase: i * 0.91 + cx * 0.05,
        });
      }
    };
    // West flank black pine groves & boundary pillars
    addPatch(-78, -95, 'propPine', 8, 42, 0.85, 1.35);
    addPatch(-62, -165, 'propPillar', 4, 28, 0.9, 1.15);
    addPatch(-95, -230, 'propPine', 7, 45, 0.9, 1.4);
    addPatch(-44, -205, 'propBrazier', 3, 24, 0.85, 1.05);
    // East flank cairn clusters, heather braziers & pine stands
    addPatch(76, -110, 'propCairn', 6, 36, 0.85, 1.25);
    addPatch(86, -180, 'propPine', 8, 44, 0.85, 1.35);
    addPatch(56, -145, 'propBrazier', 3, 22, 0.85, 1.1);
    addPatch(105, -245, 'propCairn', 5, 32, 0.8, 1.2);
    // Approaches to Widow's Notch ruin (x: 24, z: -265)
    addPatch(-28, -255, 'propBrazier', 3, 18, 0.9, 1.15);
    addPatch(68, -275, 'propPillar', 3, 22, 0.95, 1.15);
    addPatch(-16, -320, 'propPine', 6, 38, 0.85, 1.3);
    addPatch(62, -335, 'propCairn', 5, 34, 0.85, 1.2);
    return props;
  }

  _preloadAssets() {
    const entries = Object.entries(ASSET_MANIFEST);
    const updateGauge = () => {
      const ratio = this.loadedCount / this.totalAssets;
      const deg = -125 + ratio * 250;
      const km = Math.round(ratio * 565);
      this.dom.gaugeNeedle.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      this.dom.loaderReadout.textContent = `${km} km / 565 km`;
      if (this.loadedCount >= this.totalAssets) {
        setTimeout(() => {
          this.dom.loader.classList.add('is-done');
        }, 260);
      }
    };

    entries.forEach(([key, src]) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.images[key] = img;
        this.loadedCount += 1;
        updateGauge();
      };
      img.onerror = () => {
        this.loadedCount += 1;
        updateGauge();
      };
      img.src = src;
    });
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    [this.canvas, this.irisCanvas, this.particleCanvas].forEach((c) => {
      c.width = Math.max(1, Math.floor(w * dpr));
      c.height = Math.max(1, Math.floor(h * dpr));
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      const context = c.getContext('2d');
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    this.vw = w;
    this.vh = h;
    if (this.stage3d) this.stage3d.resize(w, h);
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._resize());
    window.addEventListener('pagehide', () => {
      try { this.stage3d?.dispose?.(); } catch {}
      this.stage3d = null;
    });

    // Opening beacon click
    this.dom.btnLightBeacon.addEventListener('click', () => this.lightTheBeacon());
    this.canvas.addEventListener('click', () => {
      if (!this.beaconLit) this.lightTheBeacon();
    });

    // Hero CTA triggers Move 1
    this.dom.btnExploreKeep.addEventListener('click', () => {
      if (!this.beaconLit) this.lightTheBeacon();
      this.triggerStageMove(1);
    });

    // Stage rail dots
    this.dom.stageDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        if (!this.beaconLit) this.lightTheBeacon();
        this.triggerStageMove(Number(dot.dataset.stage || 0));
      });
    });

    // Drag orbit + cursor parallax on stage canvas
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.beaconLit || this.stage === 3) return;
      this.cam.dragging = true;
      this.cam.dragLastX = e.clientX;
      this.cam.dragLastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / Math.max(1, this.vw) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, this.vh) - 0.5) * 2;
      this.cam.targetParallaxX = nx;
      this.cam.targetParallaxY = ny;

      if (this.cam.dragging && this.stage < 3) {
        const dx = e.clientX - this.cam.dragLastX;
        const dy = e.clientY - this.cam.dragLastY;
        this.cam.dragLastX = e.clientX;
        this.cam.dragLastY = e.clientY;
        this.cam.targetAngle = (this.cam.targetAngle - dx * 0.045 + 24) % 24;
        this.cam.targetOffsetY = Math.max(-0.12, Math.min(0.14, this.cam.targetOffsetY + dy * 0.0005));
      }

      // Loose particle cursor trail inside Sovereign Archive
      if (this.iris.state === 'open_archive') {
        this._spawnArchiveCursorParticles(e.clientX, e.clientY);
      }
    });
    window.addEventListener('pointerup', () => {
      this.cam.dragging = false;
    });

    // Momentum-guarded scroll handler for 3 camera moves + fresh 4th scroll for Sovereign Archive
    window.addEventListener('wheel', (e) => {
      if (this.dom.entryModal.classList.contains('is-open')) return;
      const now = performance.now();

      // Archive vertical scrolling / entry stepping
      if (this.iris.state === 'open_archive') {
        const overlay = this.dom.archiveOverlay;
        const atTop = overlay.scrollTop <= 8;
        if (Math.abs(e.deltaY) < 18) return;
        if (e.deltaY > 0 && this.archiveIndex < ARCHIVE_ENTRIES.length - 1 && atTop) {
          if (now - this.lastArchiveGestureAt > 480) {
            e.preventDefault();
            this.lastArchiveGestureAt = now;
            this.stepArchiveEntry(1);
          }
        } else if (e.deltaY < 0 && this.archiveIndex > 0 && atTop) {
          if (now - this.lastArchiveGestureAt > 480) {
            e.preventDefault();
            this.lastArchiveGestureAt = now;
            this.stepArchiveEntry(-1);
          }
        }
        return;
      }

      if (!this.beaconLit || this.iris.state !== 'closed') return;
      if (Math.abs(e.deltaY) < 18) return;

      const deltaGap = now - this.lastWheelAt;
      this.lastWheelAt = now;

      // In Stage 3 (playable exploration): only a FRESH downward scroll gesture opens Archive
      if (this.stage === 3 && e.deltaY > 22) {
        const settledFor = now - this.stageSettledAt;
        if (settledFor >= 750 && deltaGap >= 300) {
          e.preventDefault();
          this.openSovereignArchive();
        }
        return;
      }

      if (deltaGap < 260 && now - this.stageSettledAt < 850) return;
      if (now - this.stageSettledAt < 780) return;

      if (e.deltaY > 0 && this.stage < 3) {
        e.preventDefault();
        this.triggerStageMove(this.stage + 1);
      } else if (e.deltaY < 0 && this.stage > 0) {
        e.preventDefault();
        this.triggerStageMove(this.stage - 1);
      }
    }, { passive: false });

    // Keyboard controls for W/A/D/E exploration + Archive navigation
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.dom.entryModal.classList.contains('is-open')) {
        this.closeEntryModal();
        return;
      }
      if (this.iris.state === 'open_archive') {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') this.stepArchiveEntry(1);
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') this.stepArchiveEntry(-1);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') this.explore.keys.w = true;
      if (k === 's' || k === 'arrowdown') this.explore.keys.s = true;
      if (k === 'a' || k === 'arrowleft') this.explore.keys.a = true;
      if (k === 'd' || k === 'arrowright') this.explore.keys.d = true;
      if (k === 'e' && this.stage === 3 && this.iris.state === 'closed') {
        this.toggleGreatHallCockpit();
      }
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') this.explore.keys.w = false;
      if (k === 's' || k === 'arrowdown') this.explore.keys.s = false;
      if (k === 'a' || k === 'arrowleft') this.explore.keys.a = false;
      if (k === 'd' || k === 'arrowright') this.explore.keys.d = false;
    });

    // Cockpit clickable Signal Brazier lever
    this.dom.btnCockpitBeaconSwitch.addEventListener('click', () => {
      this.beaconsActive = !this.beaconsActive;
      this.dom.btnCockpitBeaconSwitch.classList.toggle('is-on', this.beaconsActive);
      this.dom.btnCockpitBeaconSwitch.setAttribute('aria-pressed', String(this.beaconsActive));
      this.dom.cockpitBeaconState.textContent = this.beaconsActive ? 'Beacons On' : 'Beacons Dark';
      this.audio.playSwitchTick(this.beaconsActive);
    });

    // Persistent Sound Toggle synced across header & footer
    const toggleSoundHandler = () => {
      const muted = this.audio.toggleMute();
      const label = muted ? 'Sound: Off' : 'Sound: On';
      this.dom.btnToggleSound.textContent = label;
      this.dom.btnToggleSound.setAttribute('aria-pressed', String(!muted));
      this.dom.btnFooterSound.textContent = label;
      this.dom.btnFooterSound.setAttribute('aria-pressed', String(!muted));
    };
    this.dom.btnToggleSound.addEventListener('click', toggleSoundHandler);
    this.dom.btnFooterSound.addEventListener('click', toggleSoundHandler);

    // Archive triggers & buttons
    this.dom.btnScrollToArchiveCue.addEventListener('click', () => this.openSovereignArchive());
    this.dom.btnOpenArchiveNav.addEventListener('click', () => {
      if (!this.beaconLit) this.lightTheBeacon();
      this.openSovereignArchive();
    });
    this.dom.btnArchivePrev.addEventListener('click', () => this.stepArchiveEntry(-1));
    this.dom.btnArchiveNext.addEventListener('click', () => this.stepArchiveEntry(1));
    this.dom.archivePeekPrev.addEventListener('click', () => this.stepArchiveEntry(-1));
    this.dom.archivePeekNext.addEventListener('click', () => this.stepArchiveEntry(1));

    // Curved-glass bow hover + internal parallax on Archive card & Emblem tilt
    this._bindGlassHover(this.dom.archiveGlassCard, 12, 16);
    this._bindGlassHover(this.dom.archiveEmblemTile, 6, 6);

    // Touch swipe for Sovereign Archive
    this.dom.archiveOverlay.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) this.touchStartY = e.touches[0].clientY;
    }, { passive: true });
    this.dom.archiveOverlay.addEventListener('touchend', (e) => {
      if (this.touchStartY === null || e.changedTouches.length === 0) return;
      const dy = this.touchStartY - e.changedTouches[0].clientY;
      this.touchStartY = null;
      if (Math.abs(dy) > 48) {
        this.stepArchiveEntry(dy > 0 ? 1 : -1);
      }
    }, { passive: true });

    // Field Note Lightbox
    this.dom.btnViewEntry.addEventListener('click', () => this.openEntryModal());
    this.dom.archiveGlassCard.addEventListener('click', () => this.openEntryModal());
    this.dom.archiveEmblemTile.addEventListener('click', () => this.openEntryModal());
    this.dom.btnCloseEntryModal.addEventListener('click', () => this.closeEntryModal());
    this.dom.entryModal.addEventListener('click', (e) => {
      if (e.target === this.dom.entryModal) this.closeEntryModal();
    });

    // Footer navigation: Return to Frontier & Back to Top
    this.dom.btnReturnFrontier.addEventListener('click', () => this.returnToFrontier());
    this.dom.btnBackToTop.addEventListener('click', () => {
      this.returnToFrontier(() => {
        this.explore.cockpit = false;
        this.audio.setInteriorMix(false);
        this.triggerStageMove(0);
      });
    });
  }

  _bindGlassHover(el, maxTilt, maxParallax) {
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / Math.max(1, rect.width);
      const py = (e.clientY - rect.top) / Math.max(1, rect.height);
      const rx = (0.5 - py) * maxTilt;
      const ry = (px - 0.5) * maxTilt;
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      el.style.setProperty('--img-x', `${((0.5 - px) * maxParallax).toFixed(1)}px`);
      el.style.setProperty('--img-y', `${((0.5 - py) * maxParallax).toFixed(1)}px`);
      el.style.transform = `perspective(920px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.032)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--img-x', '0px');
      el.style.setProperty('--img-y', '0px');
      el.style.transform = 'perspective(920px) rotateX(0deg) rotateY(0deg) scale(1)';
    });
  }

  lightTheBeacon() {
    if (this.beaconLit) return;
    this.beaconLit = true;
    this.stageSettledAt = performance.now();
    this.dom.btnLightBeacon.classList.add('is-hidden');
    this.dom.header.classList.add('is-visible');
    this.dom.heroCopy.classList.add('is-visible');
    this.dom.stageRail.classList.add('is-visible');
    this.dom.marqueeStrip.classList.add('is-visible');
    this.audio.startOnBeaconClick();
  }

  triggerStageMove(targetStage) {
    const next = Math.max(0, Math.min(3, targetStage));
    if (next === this.stage && this.beaconLit) return;
    const dir = next > this.stage ? 1 : -1;
    this.stage = next;
    this.stageSettledAt = performance.now();

    const preset = CAMERA_STAGES[next];
    this.cam.targetAngle = preset.angle;
    this.cam.targetZoom = preset.zoom;
    this.cam.targetOffsetY = preset.offsetY;
    this.cam.targetPitch = preset.pitch;

    this.dom.stageDots.forEach((d, idx) => d.classList.toggle('active', idx === next));
    this.dom.heroCopy.classList.toggle('is-visible', next === 0);
    this.dom.marqueeStrip.classList.toggle('is-visible', next === 0);
    this.dom.exploreHud.classList.toggle('is-visible', next === 3);

    if (next < 3) {
      this.explore.cockpit = false;
      document.body.classList.remove('is-cockpit');
      this.dom.cockpitInstruments.classList.remove('is-visible');
      this.dom.landmarkCaption.classList.remove('is-visible');
      this.audio.setInteriorMix(false);
    }
    this.audio.playCameraMoveWhoosh(dir * 0.55);
  }

  toggleGreatHallCockpit() {
    this.explore.cockpit = !this.explore.cockpit;
    document.body.classList.toggle('is-cockpit', this.explore.cockpit);
    this.dom.cockpitInstruments.classList.toggle('is-visible', this.explore.cockpit);
    this.dom.hudViewMode.textContent = this.explore.cockpit ? 'Great Hall War-Table' : 'Exterior Survey';
    this.audio.setInteriorMix(this.explore.cockpit);
    this.audio.playSwitchTick(this.explore.cockpit);
  }

  openSovereignArchive() {
    if (this.iris.state === 'closing' || this.iris.state === 'open_archive') return;
    document.body.classList.add('is-archive-open');
    this.dom.exploreHud?.classList.remove('is-visible');
    this.dom.stageRail?.classList.remove('is-visible');
    this.iris.state = 'closing';
    this.iris.progress = 0;
    this.audio.setArchiveMix(true);
    this.audio.playCameraMoveWhoosh(0);
  }

  returnToFrontier(afterCallback = null) {
    if (this.iris.state !== 'open_archive') return;
    this._afterIrisOpen = afterCallback;
    document.body.classList.remove('is-archive-open');
    this.dom.archiveOverlay.classList.remove('is-open');
    this.iris.state = 'opening';
    this.iris.progress = 1;
    this.audio.setArchiveMix(false);
    this.audio.playCameraMoveWhoosh(0);
  }

  stepArchiveEntry(delta) {
    const next = Math.max(0, Math.min(ARCHIVE_ENTRIES.length - 1, this.archiveIndex + delta));
    if (next === this.archiveIndex) return;
    this.archiveIndex = next;
    this.dom.archiveGrid.classList.add('is-shifting');
    setTimeout(() => {
      this._renderArchiveEntry(next);
      this.dom.archiveGrid.classList.remove('is-shifting');
    }, 170);
    this.audio.playSwitchTick(delta > 0);
  }

  _renderArchiveEntry(idx) {
    const entry = ARCHIVE_ENTRIES[idx];
    this.dom.archiveIndex.textContent = entry.index;
    this.dom.archiveTitle.textContent = entry.title;
    this.dom.archiveSub.textContent = entry.subtitle;
    this.dom.archiveCardImg.src = entry.image;
    this.dom.archiveCardImg.alt = entry.title;
    this.dom.archiveEmblemSvg.innerHTML = entry.emblemSvg;
    this.dom.archiveEmblemCaption.textContent = entry.emblemCaption;

    const prevEntry = ARCHIVE_ENTRIES[idx - 1];
    const nextEntry = ARCHIVE_ENTRIES[idx + 1];
    this.dom.archivePeekPrev.style.display = prevEntry ? 'block' : 'none';
    if (prevEntry) this.dom.archivePeekPrev.style.backgroundImage = `url('${prevEntry.image}')`;
    this.dom.archivePeekNext.style.display = nextEntry ? 'block' : 'none';
    if (nextEntry) this.dom.archivePeekNext.style.backgroundImage = `url('${nextEntry.image}')`;
  }

  openEntryModal() {
    const entry = ARCHIVE_ENTRIES[this.archiveIndex];
    this.dom.entryModalImg.src = entry.image;
    this.dom.entryModalImg.alt = entry.title;
    this.dom.entryModalTitle.textContent = `${entry.title} — ${entry.emblemCaption}`;
    this.dom.entryModalNote.textContent = entry.note;
    this.dom.entryModal.classList.add('is-open');
  }

  closeEntryModal() {
    this.dom.entryModal.classList.remove('is-open');
  }

  _spawnArchiveCursorParticles(x, y) {
    const now = performance.now();
    const dt = Math.max(8, now - this.lastCursor.t);
    const dist = Math.hypot(x - this.lastCursor.x, y - this.lastCursor.y);
    const speed = dist / dt;
    this.lastCursor = { x, y, t: now };

    const count = Math.min(4, Math.max(1, Math.floor(speed * 2.5)));
    const spread = 6 + Math.min(28, speed * 18);
    for (let i = 0; i < count; i++) {
      this.archiveParticles.push({
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread,
        vx: (Math.random() - 0.5) * (0.4 + speed * 0.9),
        vy: (Math.random() - 0.5) * (0.4 + speed * 0.9) - 0.15,
        r: 1.4 + Math.random() * 2.4,
        life: 1,
        decay: 0.028 + Math.random() * 0.025,
        gold: Math.random() > 0.35,
      });
    }
    if (this.archiveParticles.length > 140) {
      this.archiveParticles.splice(0, this.archiveParticles.length - 140);
    }
  }

  _shortestAngleDelta(curr, target) {
    let diff = ((target - curr + 12) % 24) - 12;
    if (diff < -12) diff += 24;
    return diff;
  }

  _updateSimulation(dt, now) {
    // Beacon reveal glow
    const targetGlow = this.beaconLit ? (this.beaconsActive ? 1 : 0.42) : 0;
    this.beaconGlow += (targetGlow - this.beaconGlow) * Math.min(1, dt * 2.4);

    // Smooth camera & parallax interpolation
    const lerp = Math.min(1, dt * 4.2);
    if (!this.cam.dragging) {
      this.cam.angle = (this.cam.angle + this._shortestAngleDelta(this.cam.angle, this.cam.targetAngle) * lerp + 24) % 24;
    } else {
      this.cam.angle = this.cam.targetAngle;
    }
    this.cam.zoom += (this.cam.targetZoom - this.cam.zoom) * lerp;
    this.cam.offsetY += (this.cam.targetOffsetY - this.cam.offsetY) * lerp;
    this.cam.parallaxX += (this.cam.targetParallaxX - this.cam.parallaxX) * Math.min(1, dt * 5.0);
    this.cam.parallaxY += (this.cam.targetParallaxY - this.cam.parallaxY) * Math.min(1, dt * 5.0);

    // Transition smoothly into Playable Frontier Survey on Stage 3
    const targetExplore = this.stage === 3 ? 1 : 0;
    this.explore.blend += (targetExplore - this.explore.blend) * Math.min(1, dt * 2.8);

    // Cockpit interior blend
    const targetCockpit = (this.stage === 3 && this.explore.cockpit) ? 1 : 0;
    this.explore.cockpitBlend += (targetCockpit - this.explore.cockpitBlend) * Math.min(1, dt * 4.5);

    // Playable Frontier Movement (W/A/D inertia + Widow's Notch circular collision!)
    if (this.stage === 3 && this.iris.state === 'closed') {
      const accel = 46;
      const steerRate = 1.45;
      if (this.explore.keys.w) {
        this.explore.speed = Math.min(this.explore.maxSpeed, this.explore.speed + accel * dt);
      } else if (this.explore.keys.s) {
        this.explore.speed = Math.max(-18, this.explore.speed - accel * 0.8 * dt);
      } else {
        this.explore.speed *= Math.pow(0.24, dt); // gentle alpine inertia
        if (Math.abs(this.explore.speed) < 0.25) this.explore.speed = 0;
      }

      if (this.explore.keys.a) this.explore.heading -= steerRate * dt;
      if (this.explore.keys.d) this.explore.heading += steerRate * dt;

      let nx = this.explore.x + Math.sin(this.explore.heading) * this.explore.speed * dt;
      let nz = this.explore.z - Math.cos(this.explore.heading) * this.explore.speed * dt;

      // Soft frontier bounds
      nx = Math.max(-210, Math.min(210, nx));
      nz = Math.max(-440, Math.min(60, nz));

      // Real collision against Widow's Notch shattered basalt chasm & piers (x: 24, z: -265, r: 42)
      const wx = 24;
      const wz = -265;
      const dx = nx - wx;
      const dz = nz - wz;
      const dist = Math.hypot(dx, dz);
      const minDist = 42;
      if (dist < minDist && dist > 0.001) {
        nx = wx + (dx / dist) * minDist;
        nz = wz + (dz / dist) * minDist;
        this.explore.speed *= 0.65;
      }
      this.explore.x = nx;
      this.explore.z = nz;

      // Update live telemetry & functional Great Hall brass instruments
      const speedNorm = Math.min(1, Math.abs(this.explore.speed) / this.explore.maxSpeed);
      const kmPerDay = Math.round(speedNorm * 38);
      const deg = Math.round(((this.explore.heading * 180 / Math.PI) % 360 + 360) % 360);
      const cardinal = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
      const bearingText = `${String(deg).padStart(3, '0')}° ${cardinal}`;

      this.dom.hudSpeed.textContent = `${kmPerDay} km/d`;
      this.dom.hudBearing.textContent = bearingText;
      this.dom.cockpitSpeedVal.textContent = `${kmPerDay} km/d`;
      this.dom.cockpitSpeedNeedle.style.transform = `rotate(${(-120 + speedNorm * 240).toFixed(1)}deg)`;
      this.dom.cockpitCompassRose.style.transform = `rotate(${(-deg).toFixed(1)}deg)`;
      this.dom.cockpitHeadingLabel.textContent = `Bearing ${bearingText}`;
      this.audio.updateSpeedHum(speedNorm);

      // Contextual Landmark Caption
      let nearest = null;
      let bestDist = Infinity;
      for (const lm of LANDMARKS) {
        const d = Math.hypot(this.explore.x - lm.x, this.explore.z - lm.z);
        if (d < lm.r && d < bestDist) {
          bestDist = d;
          nearest = lm;
        }
      }
      if (nearest) {
        this.dom.hudSector.textContent = nearest.title.split('—')[0].trim();
        if (this.explore.activeLandmarkId !== nearest.title) {
          this.explore.activeLandmarkId = nearest.title;
          this.dom.captionTitle.textContent = nearest.title;
          this.dom.captionBody.textContent = nearest.body;
        }
        this.dom.landmarkCaption.classList.add('is-visible');
      } else {
        this.dom.hudSector.textContent = 'Northern March';
        this.dom.landmarkCaption.classList.remove('is-visible');
      }
    }

    // Update ambient snow, ravens & distant mountain eagle
    for (const m of this.snowMotes) {
      m.x = (m.x + m.vx * dt + 1) % 1;
      m.y = (m.y + m.vy * dt + 1) % 1;
    }
    for (const r of this.ravens) {
      r.phase += dt * 4.8;
      r.turnTimer -= dt;
      if (r.turnTimer <= 0) {
        r.vx = -r.vx;
        r.turnTimer = 4 + Math.random() * 5;
      }
      r.x += r.vx * dt;
      if (r.x < -0.08) r.x = 1.08;
      if (r.x > 1.08) r.x = -0.08;
    }
    this.eagle.wingPhase += dt * 2.1;
    this.eagle.x += this.eagle.speed * dt;
    if (this.eagle.x > 1.25) this.eagle.x = -0.25;

    // Update champagne-gold oval iris transition
    if (this.iris.state === 'closing') {
      this.iris.progress = Math.min(1, this.iris.progress + dt * 1.45);
      if (this.iris.progress >= 1) {
        this.iris.state = 'open_archive';
        this.dom.archiveOverlay.classList.add('is-open');
        this.dom.archiveOverlay.scrollTop = 0;
      }
    } else if (this.iris.state === 'opening') {
      this.iris.progress = Math.max(0, this.iris.progress - dt * 1.55);
      if (this.iris.progress <= 0) {
        this.iris.state = 'closed';
        if (typeof this._afterIrisOpen === 'function') {
          const cb = this._afterIrisOpen;
          this._afterIrisOpen = null;
          cb();
        }
      }
    }

    // Update archive loose cursor particles
    if (this.iris.state === 'open_archive') {
      for (let i = this.archiveParticles.length - 1; i >= 0; i--) {
        const p = this.archiveParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        if (p.life <= 0) this.archiveParticles.splice(i, 1);
      }
    }
  }

  _drawStage(now) {
    const ctx = this.ctx;
    const w = this.vw;
    const h = this.vh;
    const glow = this.beaconGlow;

    // When Real-Time WebGL2 3D Stage is active, clear 2D overlay canvas transparently
    // so the live 8K-baked 3D Draco GLB scene shines behind the cockpit & opening vignette!
    if (this.stage3d && this.stage3d.ready) {
      ctx.clearRect(0, 0, w, h);
    } else {
      // 1. Night Alpine Sky Gradient (Pure-2D Graceful Fallback)
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, glow > 0.05 ? '#070b14' : '#030406');
      sky.addColorStop(0.58, `rgb(${Math.round(8 + glow * 16)}, ${Math.round(11 + glow * 21)}, ${Math.round(18 + glow * 32)})`);
      sky.addColorStop(1, '#080b10');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      if (glow > 0.01) {
        const cx = w * 0.5 - this.cam.parallaxX * 26;
        const cy = h * 0.46 - this.cam.parallaxY * 18;
        const rad = Math.max(w, h) * (0.25 + glow * 0.65);
        const aura = ctx.createRadialGradient(cx, cy, 12, cx, cy, rad);
        if (this.beaconsActive) {
          aura.addColorStop(0, `rgba(226, 141, 59, ${(0.26 * glow).toFixed(3)})`);
          aura.addColorStop(0.32, `rgba(116, 152, 198, ${(0.14 * glow).toFixed(3)})`);
        } else {
          aura.addColorStop(0, `rgba(120, 156, 196, ${(0.15 * glow).toFixed(3)})`);
          aura.addColorStop(0.38, `rgba(48, 66, 94, ${(0.1 * glow).toFixed(3)})`);
        }
        aura.addColorStop(1, 'rgba(6, 7, 10, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, w, h);
      }

      if (glow > 0.05) {
        const headingShift = this.explore.blend * (this.explore.heading * 260);
        this._drawMountainRidge(ctx, w, h, h * 0.61, 54, headingShift * 0.35 + this.cam.parallaxX * 16, `rgba(18, 25, 38, ${(0.88 * glow).toFixed(2)})`, 0.0042);
        this._drawMountainRidge(ctx, w, h, h * 0.69, 42, headingShift * 0.68 + this.cam.parallaxX * 30, `rgba(13, 18, 28, ${(0.95 * glow).toFixed(2)})`, 0.0068);
      }
      if (glow > 0.2) this._drawWildlife(ctx, w, h, glow);

      const keepAlpha = 1 - this.explore.blend;
      if (keepAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = keepAlpha;
        this._drawBlackthorneKeep(ctx, w, h, glow);
        ctx.restore();
      }
      if (this.explore.blend > 0.01) {
        ctx.save();
        ctx.globalAlpha = this.explore.blend;
        this._drawFrontierWorld(ctx, w, h, now);
        ctx.restore();
      }
      if (glow > 0.06) {
        ctx.save();
        ctx.fillStyle = '#dce7f5';
        for (const m of this.snowMotes) {
          ctx.globalAlpha = m.alpha * glow * (1 - this.explore.cockpitBlend * 0.65);
          ctx.beginPath();
          ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 7. Great Hall Sovereign War-Table Cockpit Frame (Stage 3 + [E])
    if (this.explore.cockpitBlend > 0.01 && this.images.cockpitFrame) {
      ctx.save();
      ctx.globalAlpha = this.explore.cockpitBlend;
      const scale = 1.06 - this.explore.cockpitBlend * 0.06;
      const dw = w * scale;
      const dh = h * scale;
      const dx = (w - dw) * 0.5 - this.cam.parallaxX * 10;
      const dy = (h - dh) * 0.5 - this.cam.parallaxY * 8;
      ctx.drawImage(this.images.cockpitFrame, dx, dy, dw, dh);

      // Subtle warm reflection glint along the lancet glass edges
      const glint = ctx.createLinearGradient(0, 0, w, h * 0.7);
      glint.addColorStop(0, 'rgba(235, 216, 168, 0.05)');
      glint.addColorStop(0.5, 'rgba(130, 175, 220, 0.03)');
      glint.addColorStop(1, 'rgba(226, 141, 59, 0.07)');
      ctx.fillStyle = glint;
      ctx.fillRect(0, 0, w, h * 0.75);
      ctx.restore();
    }

    // 8. Opening circular dark frost-pool vignette before Beacon is lit
    if (glow < 0.99) {
      const poolStrength = 1 - glow;
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.14, w * 0.5, h * 0.48, Math.min(w, h) * 0.44);
      vig.addColorStop(0, 'rgba(4, 5, 8, 0)');
      vig.addColorStop(0.65, `rgba(4, 5, 8, ${(0.76 * poolStrength).toFixed(3)})`);
      vig.addColorStop(1, `rgba(4, 5, 8, ${(0.97 * poolStrength).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }
  }

  _drawMountainRidge(ctx, w, h, baseY, amp, offset, color, freq) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 24; x += 24) {
      const n = Math.sin((x + offset) * freq) * amp
        + Math.sin((x + offset) * freq * 2.3 + 1.4) * (amp * 0.42)
        + Math.cos((x + offset) * freq * 4.7) * (amp * 0.16);
      ctx.lineTo(x, baseY - Math.abs(n));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  _drawWildlife(ctx, w, h, glow) {
    ctx.save();
    // Distant gliding mountain eagle
    const ex = this.eagle.x * w;
    const ey = this.eagle.y * h + Math.sin(this.eagle.wingPhase) * 6;
    ctx.strokeStyle = `rgba(182, 198, 218, ${(0.45 * glow).toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const wingDip = Math.sin(this.eagle.wingPhase) * 5;
    ctx.moveTo(ex - 20, ey - 3 + wingDip);
    ctx.quadraticCurveTo(ex - 8, ey - 9, ex, ey);
    ctx.quadraticCurveTo(ex + 8, ey - 9, ex + 20, ey - 3 + wingDip);
    ctx.stroke();

    // Small loosely spaced flocks of northern ravens
    ctx.strokeStyle = `rgba(20, 26, 36, ${(0.78 * glow).toFixed(2)})`;
    for (const r of this.ravens) {
      const rx = r.x * w - this.cam.parallaxX * 22;
      const ry = r.y * h + Math.sin(r.phase * 0.5) * 8;
      const flap = Math.sin(r.phase) * 4 * r.scale;
      const span = 7.5 * r.scale;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rx - span, ry + flap);
      ctx.quadraticCurveTo(rx - span * 0.4, ry - 3, rx, ry);
      ctx.quadraticCurveTo(rx + span * 0.4, ry - 3, rx + span, ry + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBlackthorneKeep(ctx, w, h, glow) {
    const cx = w * 0.5 - this.cam.parallaxX * 32;
    const cy = h * (0.5 + this.cam.offsetY) - this.cam.parallaxY * 22;
    const baseSize = Math.min(w * 0.72, h * 0.82) * this.cam.zoom;
    const drawW = baseSize * 1.25;
    const drawH = baseSize * 0.84;

    if (!this.beaconLit && this.images.heroUnlit) {
      ctx.drawImage(this.images.heroUnlit, cx - drawW * 0.5, cy - drawH * 0.5, drawW, drawH);
      return;
    }

    // Use 24-frame turntable for crisp multi-angle orbital rotation & moves
    if (this.images.turntable) {
      const sheet = this.images.turntable;
      const cols = 6;
      const rows = 4;
      const fw = sheet.width / cols;
      const fh = sheet.height / rows;
      const frameIdx = Math.floor(((this.cam.angle % 24) + 24) % 24);
      const col = frameIdx % cols;
      const row = Math.floor(frameIdx / cols);
      ctx.drawImage(sheet, col * fw, row * fh, fw, fh, cx - drawW * 0.5, cy - drawH * 0.5, drawW, drawH);

      // Subtle warm brazier shimmer when beacons are active
      if (this.beaconsActive && glow > 0.35) {
        const pulse = 0.08 + Math.sin(performance.now() * 0.004) * 0.03;
        const flare = ctx.createRadialGradient(cx, cy - drawH * 0.04, 6, cx, cy - drawH * 0.04, drawW * 0.32);
        flare.addColorStop(0, `rgba(235, 162, 74, ${(pulse * glow).toFixed(3)})`);
        flare.addColorStop(1, 'rgba(235, 162, 74, 0)');
        ctx.fillStyle = flare;
        ctx.fillRect(cx - drawW * 0.4, cy - drawH * 0.4, drawW * 0.8, drawH * 0.8);
      }
    } else if (this.images.heroLit) {
      ctx.drawImage(this.images.heroLit, cx - drawW * 0.5, cy - drawH * 0.5, drawW, drawH);
    }
  }

  _drawFrontierWorld(ctx, w, h, now) {
    const horizonY = h * 0.52 - this.cam.parallaxY * 14;

    // Snow-dusted highland ground plane
    const ground = ctx.createLinearGradient(0, horizonY, 0, h);
    ground.addColorStop(0, '#131b28');
    ground.addColorStop(0.32, '#101621');
    ground.addColorStop(1, '#090c12');
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Subtle frontier road snow-track lines converging to horizon
    ctx.save();
    ctx.strokeStyle = 'rgba(182, 198, 222, 0.08)';
    ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i++) {
      const bx = w * 0.5 + i * w * 0.16 - this.explore.x * 1.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - this.explore.heading * 140, horizonY);
      ctx.lineTo(bx, h);
      ctx.stroke();
    }
    ctx.restore();

    // Project all world objects (4 Blender highland props + Widow's Notch ruin) into 2D perspective
    const cosH = Math.cos(this.explore.heading);
    const sinH = Math.sin(this.explore.heading);
    const renderList = [];

    const pushWorldSprite = (wx, wz, imgKey, baseW, baseH, sway = 0, isRuin = false) => {
      const dx = wx - this.explore.x;
      const dz = wz - this.explore.z;
      // Rotate into camera-forward frame (forward = -Z when heading = 0)
      const camX = dx * cosH + dz * sinH;
      const camZ = -dx * sinH + dz * cosH;
      const depth = -camZ; // positive in front of camera
      if (depth < 14 || depth > 520) return;

      const focal = Math.min(w, h) * 0.72;
      const sx = w * 0.5 + (camX / depth) * focal - this.cam.parallaxX * 18;
      const sy = horizonY + (34 / depth) * focal;
      const scale = focal / depth;
      renderList.push({
        depth,
        sx,
        sy,
        dw: baseW * scale,
        dh: baseH * scale,
        img: this.images[imgKey],
        imgKey,
        sway,
        isRuin,
      });
    };

    // 4 Blender highland flora & frontier markers
    for (const p of this.frontierProps) {
      const isPine = p.kind === 'propPine';
      const sway = isPine
        ? Math.sin(now * 0.0016 + p.swayPhase) * 0.045
        : (p.kind === 'propBrazier' ? Math.sin(now * 0.0022 + p.swayPhase) * 0.015 : 0);
      const sz = (isPine ? 26 : 18) * p.scale;
      pushWorldSprite(p.x, p.z, p.kind, sz, sz, sway, false);
    }

    // Widow's Notch shattered basalt bridge & seal-gate
    pushWorldSprite(24, -265, 'widowsNotch', 88, 66, 0, true);

    // Painter's algorithm sort (far -> near)
    renderList.sort((a, b) => b.depth - a.depth);

    for (const item of renderList) {
      if (!item.img) continue;
      // Distance haze + beacon illumination boost as player rides closer
      const distAlpha = Math.max(0.16, Math.min(1, 1.18 - item.depth / 460));
      const beaconBoost = this.beaconsActive ? Math.max(0, 1 - item.depth / 220) : 0;

      ctx.save();
      ctx.translate(item.sx, item.sy);
      if (item.sway) ctx.rotate(item.sway);

      // Ground contact shadow so every base feels seated into terrain
      ctx.fillStyle = `rgba(3, 5, 9, ${(0.52 * distAlpha).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, item.dw * 0.38, Math.max(2, item.dh * 0.09), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = distAlpha;
      ctx.drawImage(item.img, -item.dw * 0.5, -item.dh * 0.92, item.dw, item.dh);

      // Warm watch-beacon reveal glow on nearby Widow's Notch ruin or heather braziers
      if ((item.isRuin || item.imgKey === 'propBrazier') && beaconBoost > 0.08) {
        const glowR = item.dw * (item.isRuin ? 0.65 : 0.72);
        const bg = ctx.createRadialGradient(0, -item.dh * 0.55, 2, 0, -item.dh * 0.55, glowR);
        bg.addColorStop(0, `rgba(236, 152, 62, ${(0.32 * beaconBoost).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(236, 152, 62, 0)');
        ctx.fillStyle = bg;
        ctx.fillRect(-glowR, -item.dh * 0.55 - glowR, glowR * 2, glowR * 2);
      }
      ctx.restore();
    }

    // Subtle amber beacon beam cast forward into the winter mist when Signal Braziers are ON
    if (this.beaconsActive) {
      const beam = ctx.createRadialGradient(w * 0.5, h * 0.76, 20, w * 0.5, h * 0.66, Math.min(w, h) * 0.56);
      beam.addColorStop(0, 'rgba(235, 178, 96, 0.14)');
      beam.addColorStop(0.55, 'rgba(182, 146, 94, 0.05)');
      beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, w, h);
    }
  }

  _drawIris() {
    const ctx = this.irisCtx;
    const w = this.vw;
    const h = this.vh;
    ctx.clearRect(0, 0, w, h);

    if (this.iris.state === 'closed' || this.iris.state === 'open_archive') return;
    const p = this.iris.progress; // 0 = wide open, 1 = completely closed
    const ease = 1 - Math.pow(1 - p, 3);
    const rx = Math.max(0.5, (1 - ease) * w * 0.72);
    const ry = Math.max(0.5, (1 - ease) * h * 0.64);
    const cx = w * 0.5;
    const cy = h * 0.5;

    ctx.save();
    ctx.fillStyle = `rgba(10, 11, 14, ${(0.45 + ease * 0.55).toFixed(3)})`;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2, true);
    ctx.fill('evenodd');

    // Soft champagne-gold lens-rim glow around the shrinking oval edge
    if (rx > 4) {
      ctx.strokeStyle = `rgba(235, 216, 168, ${(0.88 * (1 - ease * 0.35)).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = 'rgba(212, 179, 110, 0.75)';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawArchiveParticles() {
    const ctx = this.particleCtx;
    ctx.clearRect(0, 0, this.vw, this.vh);
    if (this.iris.state !== 'open_archive') return;
    for (const p of this.archiveParticles) {
      ctx.save();
      ctx.globalAlpha = p.life * 0.58;
      ctx.fillStyle = p.gold ? '#ebd8a8' : '#b7c2d0';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
    this._lastTime = now;
    this._updateSimulation(dt, now);
    if (this.stage3d && this.stage3d.ready && this.iris.state !== 'open_archive') {
      this.stage3d.render({
        beaconGlow: this.beaconGlow,
        beaconsActive: this.beaconsActive,
        camAngle: this.cam.angle,
        camZoom: this.cam.zoom,
        camOffsetY: this.cam.offsetY,
        parallaxX: this.cam.parallaxX,
        parallaxY: this.cam.parallaxY,
        exploreBlend: this.explore.blend,
        exploreX: this.explore.x,
        exploreZ: this.explore.z,
        exploreHeading: this.explore.heading,
        cockpitBlend: this.explore.cockpitBlend,
      }, dt, now * 0.001);
    }
    this._drawStage(now);
    this._drawIris();
    this._drawArchiveParticles();
    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  initLocaleFromEnvironment();
  hydrateDocumentI18n(document);
  new BlackthorneShowcaseApp();
});

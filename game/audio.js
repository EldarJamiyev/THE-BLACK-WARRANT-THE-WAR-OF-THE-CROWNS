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

export class MultiChannelAudioEngine {
  constructor() {
    this.ctx = null;
    this.buses = null;
    this.muted = false;
    this.isDucked = false;
    this.duckTimer = null;
    this.volumes = {
      master: 0.85,
      music: 0.42,
      ambience: 0.45,
      sfx: 0.8,
      voice: 0.95
    };
    this.activeAmbienceId = null;
    this.activeAmbienceEl = null;
    this.activeVoiceEl = null;
    this.clipCache = new Map();
    this.musicMood = 'world';
    this.musicTimer = null;
    this.musicStep = 0;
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
      const voice = this.ctx.createGain();
      const sfx = this.ctx.createGain();
      music.connect(master);
      ambience.connect(master);
      voice.connect(master);
      sfx.connect(master);
      master.connect(this.ctx.destination);
      this.buses = { master, music, ambience, voice, sfx };
      this.syncBusGains();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  syncBusGains() {
    const duckMult = this.isDucked ? dbToGain(-8) : 1.0;
    if (this.activeAmbienceEl) {
      this.activeAmbienceEl.volume = Math.max(0, Math.min(1, this.volumes.master * this.volumes.ambience * duckMult));
    }
    if (!this.ctx || !this.buses) return;
    const now = this.ctx.currentTime;
    const rampTime = this.isDucked ? 0.14 : 0.35;
    this.buses.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, now, 0.04);
    this.buses.music.gain.setTargetAtTime(this.volumes.music * duckMult, now, rampTime);
    this.buses.ambience.gain.setTargetAtTime(this.volumes.ambience * duckMult, now, rampTime);
    this.buses.voice.gain.setTargetAtTime(this.volumes.voice, now, 0.04);
    this.buses.sfx.gain.setTargetAtTime(this.volumes.sfx, now, 0.04);
  }

  duckUnderVoice(active, autoReleaseMs = 4500) {
    if (this.duckTimer) {
      clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
    this.isDucked = Boolean(active);
    this.syncBusGains();
    if (this.isDucked && autoReleaseMs > 0) {
      this.duckTimer = setTimeout(() => {
        this.isDucked = false;
        this.syncBusGains();
      }, autoReleaseMs);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.activeAmbienceEl) {
      this.activeAmbienceEl.muted = this.muted;
    }
    this.syncBusGains();
    return this.muted;
  }

  setVolume(channel, value) {
    if (channel in this.volumes) {
      this.volumes[channel] = Math.max(0, Math.min(1, Number(value) || 0));
      this.syncBusGains();
    }
    return { ...this.volumes };
  }

  getVolumes() {
    return { ...this.volumes, muted: this.muted };
  }

  /**
   * Play a pre-baked static audio file with graceful fallback to procedural synth.
   */
  playBakedFile(url, channel = 'sfx', fallbackFn = null, varyPitch = false) {
    if (this.muted || !this.hasUserActivation() || typeof Audio === 'undefined') {
      return false;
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
        if (this.activeVoiceEl) {
          try { this.activeVoiceEl.pause(); } catch {}
        }
        this.activeVoiceEl = el;
        this.duckUnderVoice(true, 4800);
        el.addEventListener('ended', () => this.duckUnderVoice(false, 0), { once: true });
        el.addEventListener('error', () => this.duckUnderVoice(false, 0), { once: true });
      }
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (channel === 'voice') this.duckUnderVoice(false, 0);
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
    if (this.activeAmbienceId === ambienceId) return;
    this.activeAmbienceId = ambienceId;
    if (this.activeAmbienceEl) {
      try {
        this.activeAmbienceEl.pause();
      } catch {}
      this.activeAmbienceEl = null;
    }
    const url = AUDIO_PACK.ambience[ambienceId];
    if (!url || this.muted || !this.hasUserActivation() || typeof Audio === 'undefined') return;
    try {
      const el = new Audio(url);
      el.loop = true;
      el.volume = Math.max(0, Math.min(1, this.volumes.master * this.volumes.ambience));
      this.activeAmbienceEl = el;
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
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
   * so unbaked characters never share a cloned greeting voice.
   */
  playCharacterFormantCue(charOrId) {
    const ctx = this.ensureContext();
    if (!ctx) return false;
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
      window.speechSynthesis.cancel();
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
    if (clipId) {
      this.playVoice(clipId);
    }
    this.playWarHorn();
  }

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vol = 0.06 * this.volumes.master * this.volumes.sfx;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + (Math.random() - 0.5) * 40, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
    gain.gain.setValueAtTime(Math.max(0.001, vol), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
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
      const vol = 0.14 * this.volumes.master * this.volumes.sfx;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
      gain.gain.setValueAtTime(Math.max(0.001, vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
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
        const vol = (i === 0 ? 0.09 : 0.05) * this.volumes.master * this.volumes.sfx;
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
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.1);
      });
    };
    if (!this.playBakedFile(AUDIO_PACK.sfx['war-horn'], 'sfx', synthFallback)) {
      synthFallback();
    }
  }

  playSteelClash() {
    const synthFallback = () => {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const vol = 0.05 * (0.9 + Math.random() * 0.2) * this.volumes.master * this.volumes.sfx;
      osc.type = 'square';
      osc.frequency.setValueAtTime(1180 + Math.random() * 280, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.09);
      gain.gain.setValueAtTime(Math.max(0.001, vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.buses?.sfx || ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    };
    if (!this.playBakedFile(AUDIO_PACK.sfx['shieldwall-clash'], 'sfx', synthFallback, true)) {
      synthFallback();
    }
  }

  playCrossbowVolley() {
    this.playBakedFile(AUDIO_PACK.sfx['crossbow-volley'], 'sfx', () => this.playSteelClash(), true);
  }

  playMarchingHooves() {
    this.playBakedFile(AUDIO_PACK.sfx['marching-hooves'], 'sfx', () => this.playClick(), true);
  }

  /**
   * Adaptive Dark-Medieval WebAudio Soundtrack routed cleanly through `this.buses.music`
   * so the -8 dB automatic voice ducking and Music slider control it live.
   */
  setMusicMood(mood = 'world') {
    const next = ['world', 'parley', 'battle'].includes(mood) ? mood : 'world';
    if (this.musicMood === next && this.musicTimer) return;
    this.musicMood = next;
    this.ensureMusicScheduler();
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  ensureMusicScheduler() {
    if (typeof window === 'undefined' || this.musicTimer) return;
    const playStep = () => {
      if (this.muted || !this.hasUserActivation() || this.volumes.music <= 0.01) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.buses?.music) return;

      const mood = this.musicMood || 'world';
      const step = this.musicStep++;
      const now = ctx.currentTime;

      // Dark D-Dorian modal intervals (Northern Watch / Court Lute / Battle Iron)
      const worldScale = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66];
      const parleyScale = [220.0, 246.94, 261.63, 329.63, 392.0, 440.0];
      const battleScale = [110.0, 146.83, 164.81, 220.0, 261.63];

      // 1) Deep Bowed Cello Drone every 4 beats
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
        osc.start(now);
        osc.stop(now + 4.5);
      }

      // 2) Sparse Plucked Lute / Winter Harp Motif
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
        osc.start(now);
        osc.stop(now + 1.9);
      }

      // 3) Battle Frame-Drum Pulse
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
        kick.start(now);
        kick.stop(now + 0.30);
      }
    };

    this.musicTimer = setInterval(playStep, 1150);
  }
}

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

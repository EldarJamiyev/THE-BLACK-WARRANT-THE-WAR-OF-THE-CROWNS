/**
 * Dedicated ES6 Module: Cloud Neural Voice Narrator & Full-Game Reader (game/voice-narrator.js)
 *
 * Voices everything across The Black Warrant (Parley openings, NPC replies, whispers,
 * War Council, 558 Story Cards, Settlements, Atlas entries & Chronicle):
 *   - Splits *italic narration* (Narrator voice) from "spoken dialogue" (Character voice)
 *   - Routes audio through POST /api/tts (Gemini Native TTS -> Groq Orpheus -> OpenAI/ElevenLabs)
 *   - Prefetches the next queued audio segment seamlessly and caches object URLs in memory
 *   - Ducks background ambience/music via audio.duckUnderVoice(-8 dB)
 *   - Falls back cleanly to browser Web Speech API when offline or on static GitHub Pages
 */

import { audio } from './audio.js';

const VOICE_STORAGE_KEY = 'bw_voice_settings_v1';

export const TTS_PROVIDER_CHOICES = Object.freeze([
  { id: 'auto', label: 'Smart Auto Neural (Groq <1s -> Gemini -> ElevenLabs -> Browser)' },
  { id: 'groq', label: 'Groq Orpheus English (GROQ_API_KEY)' },
  { id: 'gemini', label: 'Google Gemini Native Neural TTS (GEMINI_API_KEY)' },
  { id: 'elevenlabs', label: 'ElevenLabs Neural Voice (ELEVENLABS_API_KEY)' },
  { id: 'openai_compat', label: 'Custom OpenAI-Compatible TTS (/audio/speech)' },
  { id: 'browser', label: 'Offline Browser Web Speech (No API Calls)' }
]);

export function stripMarkdownForSpeech(raw = '') {
  return String(raw || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/[*_`~#>]+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Split narrative/dialogue text into distinct voice roles:
 *   - *action beats / scene descriptions* -> voiceRole: 'narrator'
 *   - "spoken dialogue" or plain speech   -> voiceRole: 'character'
 */
export function splitProseSegments(rawText = '', character = null) {
  const src = String(rawText || '').trim();
  if (!src) return [];
  const charId = character?.id || 'envoy';
  const pitchHz = Number(character?.pitchHz) || 130;
  const parts = [];
  const regex = /\*([^*]+)\*/g;
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(src)) !== null) {
    const before = stripMarkdownForSpeech(src.slice(lastIdx, match.index)).replace(/^["“”]+|["“”]+$/g, '').trim();
    if (before) {
      parts.push({ text: before, voiceRole: 'character', characterId: charId, pitchHz, label: character?.name || 'Envoy' });
    }
    const actionBeat = stripMarkdownForSpeech(match[1]);
    if (actionBeat) {
      parts.push({ text: actionBeat, voiceRole: 'narrator', characterId: 'narrator', pitchHz: 112, label: 'Chronicle Narrator' });
    }
    lastIdx = regex.lastIndex;
  }

  const tail = stripMarkdownForSpeech(src.slice(lastIdx)).replace(/^["“”]+|["“”]+$/g, '').trim();
  if (tail) {
    parts.push({ text: tail, voiceRole: 'character', characterId: charId, pitchHz, label: character?.name || 'Envoy' });
  }
  return parts;
}

/**
 * Split long dossiers/chronicles at sentence boundaries so cloud TTS and browser speech stay crisp.
 */
export function chunkSpeechText(rawText = '', maxLen = 360) {
  const clean = stripMarkdownForSpeech(rawText);
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const sentences = clean.split(/(?<=[.!?])\s+/);
  const chunks = [];
  let buf = '';
  for (const s of sentences) {
    if (!s) continue;
    if ((buf ? `${buf} ${s}` : s).length <= maxLen) {
      buf = buf ? `${buf} ${s}` : s;
    } else {
      if (buf) chunks.push(buf);
      if (s.length <= maxLen) {
        buf = s;
      } else {
        for (let i = 0; i < s.length; i += maxLen) {
          chunks.push(s.slice(i, i + maxLen));
        }
        buf = '';
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function getVoiceSettings() {
  const def = {
    autoVoice: true,
    provider: 'auto',
    baseUrl: '',
    apiKey: '',
    model: ''
  };
  if (typeof window === 'undefined' || !window.localStorage) return def;
  try {
    const raw = window.localStorage.getItem(VOICE_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    return { ...def, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
  } catch {
    return def;
  }
}

export function saveVoiceSettings(next = {}) {
  const merged = { ...getVoiceSettings(), ...(next || {}) };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(merged));
    } catch {}
  }
  return merged;
}

class CloudVoiceNarrator {
  constructor() {
    this.queue = [];
    this.currentAudio = null;
    this.isSpeaking = false;
    this.isPaused = false;
    this.activeLabel = '';
    this.activeProvider = '';
    this.serverTtsInfo = null;
    this.listeners = new Set();
    this.blobUrlCache = new Map();
    this.playSeq = 0;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const state = this.getPlaybackState();
    for (const fn of this.listeners) {
      try { fn(state); } catch {}
    }
  }

  getPlaybackState() {
    const cfg = getVoiceSettings();
    return {
      autoVoice: Boolean(cfg.autoVoice),
      providerPref: cfg.provider || 'auto',
      isSpeaking: this.isSpeaking,
      isPaused: this.isPaused,
      remaining: this.queue.length,
      activeLabel: this.activeLabel,
      activeProvider: this.activeProvider,
      serverTtsInfo: this.serverTtsInfo
    };
  }

  async probeTtsStatus() {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
    const host = window.location?.hostname || '';
    if (host !== 'localhost' && host !== '127.0.0.1') {
      this.serverTtsInfo = { ready: false, activeProvider: 'browser' };
      return this.serverTtsInfo;
    }
    try {
      const res = await fetch('/api/tts-status', { signal: AbortSignal.timeout(1500) });
      if (res.ok) {
        this.serverTtsInfo = await res.json();
        this.notify();
        return this.serverTtsInfo;
      }
    } catch {
      // Static server
    }
    this.serverTtsInfo = { ready: false, activeProvider: 'browser' };
    return this.serverTtsInfo;
  }

  setAutoVoice(enabled) {
    const cfg = saveVoiceSettings({ autoVoice: Boolean(enabled) });
    if (!cfg.autoVoice) this.stop();
    else this.notify();
    return cfg.autoVoice;
  }

  toggleAutoVoice() {
    return this.setAutoVoice(!getVoiceSettings().autoVoice);
  }

  async fetchSegmentBlobUrl(seg, signal) {
    const cfg = getVoiceSettings();
    if (cfg.provider === 'browser') return null;
    if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
    const host = window.location?.hostname || '';
    if (host !== 'localhost' && host !== '127.0.0.1') return null;
    if (this.serverTtsInfo === null) await this.probeTtsStatus();
    if (this.serverTtsInfo?.activeProvider === 'browser' && !cfg.baseUrl && !cfg.apiKey) return null;

    const cacheKey = `${cfg.provider}|${seg.characterId}|${seg.voiceRole}|${seg.text}`;
    if (this.blobUrlCache.has(cacheKey)) {
      return this.blobUrlCache.get(cacheKey);
    }

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: seg.text,
          characterId: seg.characterId,
          voiceRole: seg.voiceRole,
          pitchHz: seg.pitchHz,
          ttsConfig: {
            provider: cfg.provider,
            baseUrl: cfg.baseUrl,
            apiKey: cfg.apiKey,
            model: cfg.model
          }
        }),
        signal
      });
      if (!res.ok) return null;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const entry = { url, provider: res.headers.get('X-TTS-Provider') || 'cloud' };
      this.blobUrlCache.set(cacheKey, entry);
      if (this.blobUrlCache.size > 32) {
        const oldestKey = this.blobUrlCache.keys().next().value;
        const old = this.blobUrlCache.get(oldestKey);
        this.blobUrlCache.delete(oldestKey);
        try { if (old?.url) URL.revokeObjectURL(old.url); } catch {}
      }
      return entry;
    } catch {
      return null;
    }
  }

  stop() {
    this.playSeq++;
    this.queue = [];
    this.isSpeaking = false;
    this.isPaused = false;
    this.activeLabel = '';
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {}
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    audio.duckUnderVoice(false, 0);
    this.notify();
  }

  pause() {
    if (!this.isSpeaking || this.isPaused) return;
    this.isPaused = true;
    if (this.currentAudio) {
      try { this.currentAudio.pause(); } catch {}
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.pause(); } catch {}
    }
    audio.duckUnderVoice(false, 0);
    this.notify();
  }

  resume() {
    if (!this.isSpeaking || !this.isPaused) return;
    this.isPaused = false;
    audio.duckUnderVoice(true, 15000);
    if (this.currentAudio) {
      this.currentAudio.play().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.resume(); } catch {}
    }
    this.notify();
  }

  skip() {
    if (!this.isSpeaking) return;
    if (this.currentAudio) {
      try {
        const el = this.currentAudio;
        this.currentAudio = null;
        el.pause();
        if (typeof el.__resolveNext === 'function') el.__resolveNext();
      } catch {}
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
  }

  async playSingleSegment(seg, mySeq, prefetchPromise = null) {
    if (mySeq !== this.playSeq || audio.muted) return;
    this.activeLabel = seg.label || (seg.voiceRole === 'narrator' ? 'Chronicle Narrator' : 'Character Voice');
    this.notify();

    const ac = new AbortController();
    const fetched = await (prefetchPromise || this.fetchSegmentBlobUrl(seg, ac.signal));
    if (mySeq !== this.playSeq || audio.muted) return;

    if (fetched?.url && typeof Audio !== 'undefined' && audio.hasUserActivation()) {
      this.activeProvider = fetched.provider;
      this.notify();
      const played = await new Promise((resolve) => {
        const el = new Audio(fetched.url);
        el.volume = Math.max(0, Math.min(1, audio.volumes.master * audio.volumes.voice));
        this.currentAudio = el;
        const done = (ok) => {
          if (this.currentAudio === el) this.currentAudio = null;
          audio.duckUnderVoice(false, 0);
          resolve(ok);
        };
        el.__resolveNext = () => done(true);
        el.addEventListener('ended', () => done(true), { once: true });
        el.addEventListener('error', () => done(false), { once: true });
        audio.duckUnderVoice(true, 30000);
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => done(false));
      });
      if (played) return;
    }

    // Fallback to native browser speechSynthesis tuned to character pitch
    if (mySeq !== this.playSeq || audio.muted) return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.activeProvider = 'browser';
      this.notify();
      await new Promise((resolve) => {
        try {
          window.speechSynthesis.cancel();
          const utt = new SpeechSynthesisUtterance(seg.text);
          const hz = Number(seg.pitchHz) || 130;
          utt.pitch = Math.max(0.65, Math.min(1.45, hz / 145));
          utt.rate = seg.voiceRole === 'narrator' ? 0.96 : (hz < 120 ? 0.92 : hz > 195 ? 1.02 : 0.97);
          utt.volume = Math.max(0, Math.min(1, audio.volumes.master * audio.volumes.voice));
          const timer = setTimeout(() => { audio.duckUnderVoice(false, 0); resolve(); }, Math.min(20000, Math.max(2500, seg.text.length * 85)));
          audio.duckUnderVoice(true, 20000);
          utt.onend = () => { clearTimeout(timer); audio.duckUnderVoice(false, 0); resolve(); };
          utt.onerror = () => { clearTimeout(timer); audio.duckUnderVoice(false, 0); resolve(); };
          window.speechSynthesis.speak(utt);
        } catch {
          resolve();
        }
      });
    }
  }

  async speakSegments(segments = []) {
    const cleanList = (Array.isArray(segments) ? segments : [])
      .filter(s => s && s.text && stripMarkdownForSpeech(s.text))
      .flatMap(s => chunkSpeechText(s.text, 360).map(chunk => ({ ...s, text: chunk })));

    if (!cleanList.length || audio.muted) return false;
    this.stop();
    const mySeq = this.playSeq;
    this.queue = [...cleanList];
    this.isSpeaking = true;
    this.isPaused = false;
    this.notify();

    let nextPrefetch = null;
    while (this.queue.length && mySeq === this.playSeq && !audio.muted) {
      const current = this.queue.shift();
      const curPrefetch = nextPrefetch;
      nextPrefetch = this.queue.length
        ? this.fetchSegmentBlobUrl(this.queue[0]).catch(() => null)
        : null;
      await this.playSingleSegment(current, mySeq, curPrefetch);
    }

    if (mySeq === this.playSeq) {
      this.isSpeaking = false;
      this.isPaused = false;
      this.activeLabel = '';
      audio.duckUnderVoice(false, 0);
      this.notify();
    }
    return true;
  }

  async speakParleyMessage(rawText, character = null, whisperNote = '') {
    const segments = splitProseSegments(rawText, character);
    if (whisperNote) {
      segments.push({
        text: stripMarkdownForSpeech(whisperNote),
        voiceRole: 'narrator',
        characterId: 'narrator',
        pitchHz: 118,
        label: 'Council Whisper'
      });
    }
    return this.speakSegments(segments);
  }

  async readText(text, { label = 'Chronicle Narrator', character = null, voiceRole = 'narrator' } = {}) {
    const chunks = chunkSpeechText(text, 360);
    const segments = chunks.map(c => ({
      text: c,
      voiceRole: character ? 'character' : voiceRole,
      characterId: character?.id || 'narrator',
      pitchHz: character?.pitchHz || 115,
      label
    }));
    return this.speakSegments(segments);
  }
}

export const voiceNarrator = new CloudVoiceNarrator();

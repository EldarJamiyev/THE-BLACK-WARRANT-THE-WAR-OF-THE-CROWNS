/**
 * Dedicated ES6 Module: Cloud Neural Voice Narrator & Full-Game Reader (game/voice-narrator.js)
 *
 * Voices everything across The Black Warrant (Parley openings, NPC replies, whispers,
 * War Council, 1,025 Story Cards, Settlements, Atlas entries & Chronicle):
 *   - Splits *italic narration* (Narrator voice) from "spoken dialogue" (Character voice)
 *   - Routes audio through POST /api/tts (Gemini Native TTS -> Groq Orpheus -> OpenAI/ElevenLabs)
 *   - Prefetches the next queued audio segment seamlessly and caches object URLs in memory
 *   - Ducks background ambience/music via audio.duckUnderVoice(-8 dB)
 *   - Falls back cleanly to browser Web Speech API when offline or on static GitHub Pages
 */

import { audio, selectBestBrowserVoice, attachTimbreToUtterance } from './audio.js';
import { BoundedMediaLRUCache, MAX_TTS_CACHE_BYTES } from './media-pipeline.js';

const VOICE_STORAGE_KEY = 'bw_voice_settings_v1';

export const TTS_PROVIDER_CHOICES = Object.freeze([
  { id: 'auto', label: 'Smart Auto Neural (Gemini 30-Voice -> Groq -> ElevenLabs -> Browser)' },
  { id: 'gemini', label: 'Google Gemini 30-Voice Studio (GEMINI_API_KEY)' },
  { id: 'groq', label: 'Groq Orpheus English (GROQ_API_KEY)' },
  { id: 'elevenlabs', label: 'ElevenLabs 23-Actor Cinema (ELEVENLABS_API_KEY)' },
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

export function extractSpokenDialogueOnly(raw = '') {
  const withoutActions = String(raw || '').replace(/\*[^*]+\*/g, ' ');
  return stripMarkdownForSpeech(withoutActions).replace(/^["“”]+|["“”]+$/g, '').trim();
}

/**
 * Split narrative/dialogue text cleanly:
 *   - narrateActions = false (Default CRPG Dialogue Mode): speaks ONLY the character's spoken lines in 1 unified clip (prevents male narrator interrupting female voices mid-reply & eliminates 429 burst spikes).
 *   - narrateActions = true: splits *action beats* (Chronicle Narrator) from "spoken dialogue" (Character voice).
 */
export function splitProseSegments(rawText = '', character = null, options = {}) {
  const src = String(rawText || '').trim();
  if (!src) return [];
  const narrateActions = Boolean(options?.narrateActions);
  const charId = character?.id || 'envoy';
  const gender = character?.gender || (Number(character?.pitchHz) >= 174 ? 'female' : 'male');
  const pitchHz = Number(character?.pitchHz) || (gender === 'female' ? 196 : 124);
  const voiceStyle = character?.voiceStyle || '';

  if (!narrateActions) {
    const spoken = extractSpokenDialogueOnly(src);
    const fallbackText = spoken || stripMarkdownForSpeech(src);
    if (!fallbackText) return [];
    return [{
      text: fallbackText,
      voiceRole: 'character',
      characterId: charId,
      gender,
      pitchHz,
      voiceStyle,
      label: character?.name || 'Envoy'
    }];
  }

  const parts = [];
  const regex = /\*([^*]+)\*/g;
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(src)) !== null) {
    const before = stripMarkdownForSpeech(src.slice(lastIdx, match.index)).replace(/^["“”]+|["“”]+$/g, '').trim();
    if (before) {
      parts.push({ text: before, voiceRole: 'character', characterId: charId, gender, pitchHz, voiceStyle, label: character?.name || 'Envoy' });
    }
    const actionBeat = stripMarkdownForSpeech(match[1]);
    if (actionBeat) {
      parts.push({ text: actionBeat, voiceRole: 'narrator', characterId: 'narrator', gender: 'male', pitchHz: 112, voiceStyle: 'Measured dark-fantasy chronicler', label: 'Chronicle Narrator' });
    }
    lastIdx = regex.lastIndex;
  }

  const tail = stripMarkdownForSpeech(src.slice(lastIdx)).replace(/^["“”]+|["“”]+$/g, '').trim();
  if (tail) {
    parts.push({ text: tail, voiceRole: 'character', characterId: charId, gender, pitchHz, voiceStyle, label: character?.name || 'Envoy' });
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

let sessionVoiceApiKey = '';

export function getVoiceSettings() {
  const def = {
    autoVoice: true,
    narrateActions: false,
    provider: 'auto',
    baseUrl: '',
    apiKey: '',
    model: ''
  };
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...def, apiKey: sessionVoiceApiKey };
  }
  try {
    const raw = window.localStorage.getItem(VOICE_STORAGE_KEY);
    if (!raw) return { ...def, apiKey: sessionVoiceApiKey };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (typeof parsed.apiKey === 'string' && parsed.apiKey) {
        if (!sessionVoiceApiKey) sessionVoiceApiKey = parsed.apiKey;
        const { apiKey: _stripped, ...safeStored } = parsed;
        try {
          window.localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(safeStored));
        } catch {}
      }
      return { ...def, ...parsed, apiKey: sessionVoiceApiKey };
    }
    return { ...def, apiKey: sessionVoiceApiKey };
  } catch {
    return { ...def, apiKey: sessionVoiceApiKey };
  }
}

export function saveVoiceSettings(next = {}) {
  const merged = { ...getVoiceSettings(), ...(next || {}) };
  if (typeof merged.apiKey === 'string') {
    sessionVoiceApiKey = merged.apiKey;
  }
  const { apiKey: _omitted, ...persistable } = merged;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(persistable));
    } catch {}
  }
  return { ...persistable, apiKey: sessionVoiceApiKey };
}

class CloudVoiceNarrator {
  constructor() {
    this.queue = [];
    this.currentAudio = null;
    this.isSpeaking = false;
    this.isPaused = false;
    this.activeLabel = '';
    this.activeVoice = '';
    this.activeProvider = '';
    this.serverTtsInfo = null;
    this.listeners = new Set();
    this.blobUrlCache = new BoundedMediaLRUCache({
      maxBytes: MAX_TTS_CACHE_BYTES,
      maxEntries: 64,
      onEvict: (old) => {
        try { if (old?.url) URL.revokeObjectURL(old.url); } catch {}
      }
    });
    this.playSeq = 0;
    this._cachedVoices = [];
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const refreshVoices = () => {
        try {
          const list = window.speechSynthesis.getVoices() || [];
          if (list.length > 0) this._cachedVoices = list;
        } catch {}
      };
      refreshVoices();
      try {
        window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
      } catch {}
    }
  }

  _canUseServerTts() {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return false;
    const proto = window.location?.protocol || '';
    if (proto !== 'http:' && proto !== 'https:') return false;
    const host = (window.location?.hostname || '').toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]') {
      return true;
    }
    const bwToken = (typeof document !== 'undefined' && document.querySelector('meta[name="bw-token"]')?.getAttribute('content')) || '';
    return Boolean(bwToken);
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
      narrateActions: Boolean(cfg.narrateActions),
      providerPref: cfg.provider || 'auto',
      isSpeaking: this.isSpeaking,
      isPaused: this.isPaused,
      remaining: this.queue.length,
      activeLabel: this.activeLabel,
      activeVoice: this.activeVoice,
      activeProvider: this.activeProvider,
      serverTtsInfo: this.serverTtsInfo
    };
  }

  async probeTtsStatus() {
    if (!this._canUseServerTts()) {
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
    if (!this._canUseServerTts()) return null;
    if (this._serverTtsBackoffUntil && Date.now() < this._serverTtsBackoffUntil) return null;
    if (this.serverTtsInfo === null) await this.probeTtsStatus();
    if (this.serverTtsInfo?.activeProvider === 'browser' && !cfg.baseUrl && !cfg.apiKey) return null;
    if (this.serverTtsInfo?.ready === false && !cfg.baseUrl && !cfg.apiKey) return null;

    const cacheKey = `${cfg.provider}|${seg.characterId}|${seg.gender || ''}|${seg.voiceRole}|${seg.text}`;
    if (this.blobUrlCache.has(cacheKey)) {
      return this.blobUrlCache.get(cacheKey);
    }

    try {
      const bwToken = (typeof document !== 'undefined' && document.querySelector('meta[name="bw-token"]')?.getAttribute('content')) || '';
      const ttsHeaders = { 'Content-Type': 'application/json' };
      if (bwToken) ttsHeaders['X-BW-Token'] = bwToken;
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: ttsHeaders,
        body: JSON.stringify({
          text: seg.text,
          characterId: seg.characterId,
          voiceRole: seg.voiceRole,
          gender: seg.gender || '',
          pitchHz: seg.pitchHz,
          voiceStyle: seg.voiceStyle || '',
          ttsConfig: {
            provider: cfg.provider,
            baseUrl: cfg.baseUrl,
            apiKey: cfg.apiKey,
            model: cfg.model
          }
        }),
        signal
      });
      if (!res.ok) {
        if (res.status === 0 || res.status === 502 || res.status === 503 || res.status === 404) {
          this._serverTtsBackoffUntil = Date.now() + 90_000;
        }
        return null;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const entry = {
        url,
        sizeBytes: blob.size || 32768,
        provider: res.headers.get('X-TTS-Provider') || 'cloud',
        voice: res.headers.get('X-TTS-Voice') || ''
      };
      this.blobUrlCache.set(cacheKey, entry, entry.sizeBytes);
      return entry;
    } catch (err) {
      if (err?.name !== 'AbortError') {
        this._serverTtsBackoffUntil = Date.now() + 90_000;
      }
      return null;
    }
  }

  stop() {
    this.playSeq++;
    this.queue = [];
    this.isSpeaking = false;
    this.isPaused = false;
    this.activeLabel = '';
    this.activeVoice = '';
    if (this._prefetchAbort) {
      try { this._prefetchAbort.abort(); } catch {}
      this._prefetchAbort = null;
    }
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
    audio.stopAllVoices?.({ resetDuck: true });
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
      this.activeVoice = fetched.voice || '';
      this.notify();
      const played = await new Promise((resolve) => {
        const el = new Audio(fetched.url);
        el.volume = Math.max(0, Math.min(1, audio.volumes.master * audio.volumes.voice));
        this.currentAudio = el;
        let settled = false;
        const done = (ok) => {
          if (settled) return;
          settled = true;
          audio.unregisterExternalVoice?.(el);
          if (this.currentAudio === el) this.currentAudio = null;
          audio.duckUnderVoice(false, 0);
          resolve(ok);
        };
        audio.registerExternalVoice?.(el, () => {
          this.playSeq++;
          this.queue = [];
          this.isSpeaking = false;
          this.isPaused = false;
          try {
            el.pause();
            el.currentTime = 0;
          } catch {}
          if (this.currentAudio === el) this.currentAudio = null;
          settled = true;
          this.notify();
          resolve(true);
        }, (vol, muted) => {
          try {
            el.muted = Boolean(muted);
            el.volume = Math.max(0, Math.min(1, Number(vol) || 0));
          } catch {}
        });
        el.__resolveNext = () => done(true);
        el.addEventListener('ended', () => done(true), { once: true });
        el.addEventListener('error', () => done(false), { once: true });
        audio.duckUnderVoice(true, 30000);
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => done(false));
      });
      if (played) return;
    }

    // Fallback to native browser speechSynthesis using strict gender-matched OS/Natural voices
    if (mySeq !== this.playSeq || audio.muted) return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.activeProvider = 'browser';
      await new Promise((resolve) => {
        try {
          window.speechSynthesis.cancel();
          const utt = new SpeechSynthesisUtterance(seg.text);
          const rawVoices = window.speechSynthesis.getVoices() || [];
          const voices = rawVoices.length > 0 ? rawVoices : (this._cachedVoices || []);
          attachTimbreToUtterance(utt, { id: seg.characterId, gender: seg.gender, pitchHz: seg.pitchHz }, voices);
          this.activeVoice = utt.voice?.name ? utt.voice.name.split(' ')[0] : '';
          this.notify();
          utt.volume = Math.max(0, Math.min(1, audio.volumes.master * audio.volumes.voice));
          let settled = false;
          let timer = null;
          const finish = () => {
            if (settled) return;
            settled = true;
            if (timer) clearTimeout(timer);
            audio.unregisterExternalVoice?.(utt);
            audio.duckUnderVoice(false, 0);
            resolve();
          };
          audio.registerExternalVoice?.(utt, () => {
            this.playSeq++;
            this.queue = [];
            this.isSpeaking = false;
            this.isPaused = false;
            if (timer) clearTimeout(timer);
            try { window.speechSynthesis.cancel(); } catch {}
            settled = true;
            this.notify();
            resolve();
          });
          timer = setTimeout(finish, Math.min(20000, Math.max(2500, seg.text.length * 85)));
          audio.duckUnderVoice(true, 20000);
          utt.onend = finish;
          utt.onerror = finish;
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
      .flatMap(s => chunkSpeechText(s.text, 220).map(chunk => ({ ...s, text: chunk })));

    if (!cleanList.length || audio.muted) return false;
    this.stop();
    const mySeq = this.playSeq;
    this.queue = [...cleanList];
    this.isSpeaking = true;
    this.isPaused = false;
    this.notify();

    // Rolling 1-ahead prefetch: fetch chunk N+1 while chunk N plays, avoiding simultaneous RPM spikes
    let nextPrefetch = null;
    while (this.queue.length && mySeq === this.playSeq && !audio.muted) {
      const current = this.queue.shift();
      const curPrefetch = nextPrefetch;
      nextPrefetch = null;
      if (this.queue.length > 0 && typeof AbortController !== 'undefined') {
        const nextSeg = this.queue[0];
        const ac = new AbortController();
        this._prefetchAbort = ac;
        nextPrefetch = this.fetchSegmentBlobUrl(nextSeg, ac.signal).catch(() => null);
      }
      await this.playSingleSegment(current, mySeq, curPrefetch);
    }

    if (mySeq === this.playSeq) {
      this._prefetchAbort = null;
      this.isSpeaking = false;
      this.isPaused = false;
      this.activeLabel = '';
      this.activeVoice = '';
      audio.duckUnderVoice(false, 0);
      this.notify();
    }
    return true;
  }

  async speakParleyMessage(rawText, character = null, whisperNote = '') {
    const cfg = getVoiceSettings();
    const segments = splitProseSegments(rawText, character, { narrateActions: Boolean(cfg.narrateActions) });
    if (whisperNote && cfg.narrateActions) {
      segments.push({
        text: stripMarkdownForSpeech(whisperNote),
        voiceRole: 'narrator',
        characterId: 'narrator',
        gender: 'male',
        pitchHz: 118,
        label: 'Council Whisper'
      });
    }
    return this.speakSegments(segments);
  }

  async readText(text, { label = 'Chronicle Narrator', character = null, voiceRole = 'narrator' } = {}) {
    const chunks = chunkSpeechText(text, 550);
    const segments = chunks.map(c => ({
      text: c,
      voiceRole: character ? 'character' : voiceRole,
      characterId: character?.id || 'narrator',
      gender: character?.gender || 'male',
      pitchHz: character?.pitchHz || 115,
      voiceStyle: character?.voiceStyle || '',
      label
    }));
    return this.speakSegments(segments);
  }
}

export const voiceNarrator = new CloudVoiceNarrator();

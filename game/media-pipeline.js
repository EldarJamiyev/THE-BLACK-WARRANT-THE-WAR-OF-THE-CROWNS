/**
 * Tiered Media Delivery & Bounded LRU Memory Cache (game/media-pipeline.js)
 *
 * Enforces disciplined asset loading across desktop and mobile:
 *   - Tier 0 (Boot Critical, < 350 KB): core UI SFX + Day 1 Blackthorne assets.
 *   - Tier 1 (Lazy Cached Streaming): biome ambience loops & 40-track adaptive soundtrack.
 *   - Tier 2 (Bounded 24 MB LRU Cache): neural TTS audio blobs & on-demand tactical foley.
 */

export const MAX_TTS_CACHE_BYTES = 24 * 1024 * 1024; // 24 MB strict browser blob cap
export const TIER0_BOOT_AUDIO_BUDGET_BYTES = 350 * 1024; // 350 KB boot SFX budget

export const MEDIA_TIER_POLICY = Object.freeze({
  tier0_boot: Object.freeze({
    maxBytes: TIER0_BOOT_AUDIO_BUDGET_BYTES,
    files: [
      'assets/audio/sfx/wax-seal.mp3',
      'assets/audio/sfx/parchment-unfold.mp3',
      'assets/audio/sfx/war-horn.mp3',
      'assets/audio/sfx/marching-hooves.mp3',
      'assets/audio/sfx/crossbow-volley.mp3',
      'assets/audio/sfx/shieldwall-clash.mp3'
    ]
  }),
  tier1_lazy_stream: Object.freeze({
    preload: 'none',
    crossfadeSec: 1.4,
    voiceDuckDb: -8,
    ambience: [
      'assets/audio/ambience/great-hall-hearth.mp3',
      'assets/audio/ambience/mountain-blizzard.mp3',
      'assets/audio/ambience/blackfen-marsh.mp3'
    ]
  }),
  tier2_lru_cache: Object.freeze({
    maxBytes: MAX_TTS_CACHE_BYTES,
    maxEntries: 64,
    evictionPolicy: 'lru_byte_budget'
  })
});

export const PRINCIPAL_VOICE_ROSTER = Object.freeze([
  'eldar_garamov',
  'aliya_jamiyeva',
  'vane_garamov',
  'cedric_ravenshield',
  'serella_garamov',
  'cassian_garamov',
  'aurelian_ix',
  'isolde_valemont',
  'rovan_iii',
  'elsbeth_goldmere',
  'othmar_veyrmark',
  'valric_thornwall'
]);

/**
 * Byte-budgeted LRU cache that revokes evicted object URLs cleanly so multi-hour
 * campaigns never leak audio blob memory.
 */
export class BoundedMediaLRUCache {
  constructor(options = {}) {
    this.maxBytes = Math.max(1024, Number(options.maxBytes || MAX_TTS_CACHE_BYTES));
    this.maxEntries = Math.max(4, Number(options.maxEntries || 64));
    this.onEvict = typeof options.onEvict === 'function' ? options.onEvict : null;
    this.map = new Map();
    this.totalBytes = 0;
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
  }

  has(key) {
    return this.map.has(key);
  }

  get(key) {
    if (!this.map.has(key)) {
      this.misses++;
      return undefined;
    }
    const rec = this.map.get(key);
    // Refresh recency
    this.map.delete(key);
    this.map.set(key, rec);
    this.hits++;
    return rec.value;
  }

  set(key, value, byteSize = 0) {
    const size = Math.max(1, Math.floor(Number(byteSize || value?.sizeBytes || 16384)));
    if (this.map.has(key)) {
      const prev = this.map.get(key);
      this.totalBytes -= prev.size;
      this.map.delete(key);
    }
    this.map.set(key, { value, size });
    this.totalBytes += size;
    this.evictToBudget();
    return value;
  }

  evictToBudget() {
    while ((this.totalBytes > this.maxBytes || this.map.size > this.maxEntries) && this.map.size > 1) {
      const oldestKey = this.map.keys().next().value;
      const oldest = this.map.get(oldestKey);
      this.map.delete(oldestKey);
      this.totalBytes = Math.max(0, this.totalBytes - oldest.size);
      this.evictions++;
      if (this.onEvict) {
        try { this.onEvict(oldest.value, oldestKey); } catch {}
      }
    }
  }

  clear() {
    for (const [key, rec] of this.map.entries()) {
      if (this.onEvict) {
        try { this.onEvict(rec.value, key); } catch {}
      }
    }
    this.map.clear();
    this.totalBytes = 0;
  }

  getStats() {
    return {
      entries: this.map.size,
      totalBytes: this.totalBytes,
      maxBytes: this.maxBytes,
      maxEntries: this.maxEntries,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions
    };
  }
}

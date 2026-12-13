/**
 * Module 10: IndexedDB Save Persistence, Autosave, Manual Slots & JSON Export/Import
 *
 * Truthful Persistence Guarantee:
 * - Never reports `{ ok: true }` if IndexedDB or localStorage write fails (e.g. QuotaExceededError).
 * - Never silently fabricates a default state when loading a corrupted or unreadable save payload.
 */

const DB_NAME = 'black_warrant_campaign_db';
const DB_VERSION = 1;
const STORE_NAME = 'save_slots';
const LAST_GOOD_KEY = 'bw_save_last_good';

/**
 * Lightweight deterministic FNV-1a 32-bit digest for payload integrity verification.
 */
export function computePayloadDigest(text) {
  let hash = 2166136261;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function resolveStorageOverride(optionsOrStorage) {
  if (!optionsOrStorage) return null;
  if (typeof optionsOrStorage.setItem === 'function' || typeof optionsOrStorage.getItem === 'function') {
    return optionsOrStorage;
  }
  if (optionsOrStorage.storageOverride) {
    return optionsOrStorage.storageOverride;
  }
  return null;
}

export async function saveGameSlot(slotId, label, simStateOrJson, optionsOrStorage = null) {
  const storageOverride = resolveStorageOverride(optionsOrStorage);
  let simState = simStateOrJson;
  let stateJson = null;

  if (typeof simStateOrJson === 'string') {
    stateJson = simStateOrJson;
    try {
      simState = JSON.parse(simStateOrJson);
    } catch (err) {
      return { ok: false, slotId, error: `Failed to parse campaign JSON string: ${err?.message || String(err)}` };
    }
  }

  if (!simState || typeof simState !== 'object' || !simState.meta) {
    return { ok: false, slotId, error: 'Invalid simulation state provided to saveGameSlot.' };
  }

  if (!stateJson) {
    try {
      stateJson = JSON.stringify(simState);
    } catch (err) {
      return { ok: false, slotId, error: `Failed to serialize campaign state: ${err?.message || String(err)}` };
    }
  }

  const electorsBacked = (simState.politics?.electors || []).filter(e => e.leaning === 'eldar_garamov' || e.backing === 'eldar').length;
  const latestEnding = simState.meta?.ending || null;
  const locId = simState.logistics?.playerParty?.locationId || 'blackthorne_keep';
  const locName = simState.logistics?.playerParty?.locationName || locId.replace(/_/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase());
  const nowIso = new Date().toISOString();

  const record = {
    slotId,
    label: label || slotId,
    timestamp: nowIso,
    savedAt: nowIso,
    day: (simState.meta?.totalDaysElapsed || 0) + 1,
    season: simState.weather?.season || 'Late Autumn',
    locationId: locId,
    locationName: locName,
    treasurySM: Math.round(simState.economy?.treasurySM ?? 0),
    granaryStoredT: Math.round(simState.economy?.grainStoresT ?? simState.economy?.granary?.storedT ?? 0),
    bannerMobilized: simState.logistics?.blackBanner?.mobilizedStrength ?? 200,
    bannerTotal: simState.logistics?.blackBanner?.totalSworn ?? 1000,
    electorsBacked,
    endingTitle: latestEnding?.title || null,
    schemaVersion: simState.meta?.schemaVersion ?? 4,
    dailyChecksum: simState.meta?.lastDailyChecksum || null,
    invariantOk: simState.meta?.lastInvariantStatus?.ok !== false,
    payloadDigest: computePayloadDigest(stateJson),
    stateJson,
    data: stateJson
  };

  if (!storageOverride) {
    try {
      const db = await openDB();
      if (db) {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(record);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
          tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
        });
        return { ok: true, slotId, timestamp: record.timestamp, backend: 'indexeddb' };
      }
    } catch {
      // Fall through to localStorage fallback, which is strictly try/catch guarded below
    }
  }

  const store = storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store || typeof store.setItem !== 'function') {
    return { ok: false, slotId, error: 'No persistent storage backend available (IndexedDB and localStorage unavailable).' };
  }

  try {
    const key = `bw_save_${slotId}`;
    // Atomic pre-overwrite last-good backup protection
    if (typeof store.getItem === 'function') {
      const prev = store.getItem(key);
      if (prev && slotId !== 'last_good') {
        try { store.setItem(LAST_GOOD_KEY, prev); } catch {}
      }
    }
    store.setItem(key, JSON.stringify(record));
    return { ok: true, slotId, timestamp: record.timestamp, backend: 'localStorage', payloadDigest: record.payloadDigest };
  } catch (err) {
    return {
      ok: false,
      slotId,
      error: `Storage write failed (${err?.name || 'StorageError'}): ${err?.message || 'Quota exceeded or storage blocked.'}`
    };
  }
}

const MAX_SUPPORTED_SCHEMA_VERSION = 4;

function validateLoadedCampaignState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return { ok: false, corrupt: true, error: 'Corrupted save data: campaign payload is not a valid object.' };
  }
  if (!state.meta || typeof state.meta !== 'object' || !state.economy || typeof state.economy !== 'object' || !state.logistics || typeof state.logistics !== 'object') {
    return { ok: false, corrupt: true, error: 'Saved campaign archive is incomplete or missing core headers (meta, economy, logistics).' };
  }
  if (state.meta.schemaVersion !== undefined && state.meta.schemaVersion !== null) {
    const sv = Number(state.meta.schemaVersion);
    if (!Number.isFinite(sv) || sv < 1 || sv > MAX_SUPPORTED_SCHEMA_VERSION) {
      return {
        ok: false,
        corrupt: true,
        error: `Unsupported save schema version (${state.meta.schemaVersion}); supported versions are 1–${MAX_SUPPORTED_SCHEMA_VERSION}.`
      };
    }
  }
  return { ok: true };
}

export async function loadGameSlot(slotId, optionsOrStorage = null) {
  const storageOverride = resolveStorageOverride(optionsOrStorage);
  if (!storageOverride) {
    try {
      const db = await openDB();
      if (db) {
        const rec = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(slotId);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        if (rec && typeof rec.stateJson === 'string') {
          try {
            const state = JSON.parse(rec.stateJson);
            const validation = validateLoadedCampaignState(state);
            if (!validation.ok) {
              return { ok: false, slotId, record: null, corrupt: true, error: validation.error };
            }
            return { ...rec, ok: true, state, data: rec.stateJson };
          } catch (parseErr) {
            return { ok: false, slotId, record: null, corrupt: true, error: `Corrupted save data in IndexedDB: ${parseErr?.message || 'Invalid JSON'}` };
          }
        }
      }
    } catch {
      // Fall through to localStorage
    }
  }

  const store = storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (store && typeof store.getItem === 'function') {
    let raw = null;
    try {
      raw = store.getItem(`bw_save_${slotId}`);
    } catch (err) {
      return { ok: false, slotId, record: null, error: `Storage read failed: ${err?.message || String(err)}` };
    }
    if (raw) {
      try {
        const rec = JSON.parse(raw);
        const state = typeof rec?.stateJson === 'string' ? JSON.parse(rec.stateJson) : rec?.state;
        const validation = validateLoadedCampaignState(state);
        if (!validation.ok) {
          return { ok: false, slotId, record: null, corrupt: true, error: validation.error };
        }
        const dataStr = typeof rec?.stateJson === 'string' ? rec.stateJson : JSON.stringify(state);
        return { ...rec, ok: true, state, data: dataStr };
      } catch (parseErr) {
        return { ok: false, slotId, record: null, corrupt: true, error: `Corrupted save data in slot "${slotId}": ${parseErr?.message || 'Parse error'}` };
      }
    }
  }
  return null;
}

export async function listSaveSlots(storageOverride = null) {
  const slots = [];
  if (!storageOverride) {
    try {
      const db = await openDB();
      if (db) {
        const all = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
        for (const r of all) {
          slots.push({
            slotId: r.slotId,
            label: r.label,
            timestamp: r.timestamp,
            savedAt: r.savedAt || r.timestamp,
            day: r.day,
            season: r.season,
            locationId: r.locationId || 'blackthorne_keep',
            locationName: r.locationName || 'Blackthorne Keep',
            treasurySM: r.treasurySM,
            granaryStoredT: r.granaryStoredT ?? null,
            bannerMobilized: r.bannerMobilized,
            bannerTotal: r.bannerTotal || 1000,
            electorsBacked: r.electorsBacked ?? 1,
            endingTitle: r.endingTitle || null,
            schemaVersion: r.schemaVersion || 4,
            dailyChecksum: r.dailyChecksum || null,
            invariantOk: r.invariantOk !== false
          });
        }
        return slots.sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
      }
    } catch {}
  }

  const store = storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (store && typeof store.length === 'number') {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.startsWith('bw_save_')) {
        try {
          const r = JSON.parse(store.getItem(k));
          if (r && r.slotId) {
            slots.push({
              slotId: r.slotId,
              label: r.label,
              timestamp: r.timestamp,
              savedAt: r.savedAt || r.timestamp,
              day: r.day,
              season: r.season,
              locationId: r.locationId || 'blackthorne_keep',
              locationName: r.locationName || 'Blackthorne Keep',
              treasurySM: r.treasurySM,
              granaryStoredT: r.granaryStoredT ?? null,
              bannerMobilized: r.bannerMobilized,
              bannerTotal: r.bannerTotal || 1000,
              electorsBacked: r.electorsBacked ?? 1,
              endingTitle: r.endingTitle || null,
              schemaVersion: r.schemaVersion || 4,
              dailyChecksum: r.dailyChecksum || null,
              invariantOk: r.invariantOk !== false
            });
          }
        } catch {
          // Ignore unreadable slot key during listing without crashing
        }
      }
    }
  }
  return slots.sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
}

export async function deleteGameSlot(slotId, optionsOrStorage = null) {
  const storageOverride = resolveStorageOverride(optionsOrStorage);
  if (!storageOverride) {
    try {
      const db = await openDB();
      if (db) {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(slotId);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        return { ok: true, slotId, backend: 'indexeddb' };
      }
    } catch {}
  }
  const store = storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (store && typeof store.removeItem === 'function') {
    try {
      store.removeItem(`bw_save_${slotId}`);
      return { ok: true, slotId, backend: 'localStorage' };
    } catch (err) {
      return { ok: false, slotId, error: err?.message || 'Delete failed' };
    }
  }
  return { ok: false, slotId, error: 'Storage backend unavailable.' };
}

export async function duplicateGameSlot(sourceSlotId, targetSlotId = null, newLabel = null, optionsOrStorage = null) {
  const loaded = await loadGameSlot(sourceSlotId, optionsOrStorage);
  if (!loaded || !loaded.ok || !loaded.state) {
    return { ok: false, error: loaded?.error || `Save slot "${sourceSlotId}" not found.` };
  }
  const copySlotId = targetSlotId || `${sourceSlotId}_copy_${Date.now().toString(36).slice(-4)}`;
  const copyLabel = newLabel || `${loaded.label || sourceSlotId} (Copy)`;
  return saveGameSlot(copySlotId, copyLabel, loaded.data || loaded.state, optionsOrStorage);
}

export function exportSaveToJSONFile(simStateOrJson, filename = null) {
  const payload = typeof simStateOrJson === 'string'
    ? simStateOrJson
    : JSON.stringify(simStateOrJson, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const day = typeof simStateOrJson === 'object' && simStateOrJson?.meta
    ? (simStateOrJson.meta.totalDaysElapsed || 0) + 1
    : 1;
  a.href = url;
  a.download = filename || `black-warrant-day-${day}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const triggerJsonExport = exportSaveToJSONFile;

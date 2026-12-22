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

const MAX_SUPPORTED_SCHEMA_VERSION = 5;

export function validateCampaignState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return { ok: false, corrupt: true, unsupportedSchema: false, error: 'Corrupted save data: campaign payload is not a valid object.' };
  }
  if (!state.meta || typeof state.meta !== 'object' || !state.economy || typeof state.economy !== 'object' || !state.logistics || typeof state.logistics !== 'object') {
    return { ok: false, corrupt: true, unsupportedSchema: false, error: 'Saved campaign archive is incomplete or missing core headers (meta, economy, logistics).' };
  }
  if (state.meta.schemaVersion !== undefined && state.meta.schemaVersion !== null) {
    const sv = Number(state.meta.schemaVersion);
    if (!Number.isFinite(sv) || sv < 1) {
      return {
        ok: false,
        corrupt: true,
        unsupportedSchema: false,
        error: `Corrupted save schema version (${state.meta.schemaVersion}); supported versions are 1–${MAX_SUPPORTED_SCHEMA_VERSION}.`
      };
    }
    if (sv > MAX_SUPPORTED_SCHEMA_VERSION) {
      return {
        ok: false,
        corrupt: false,
        unsupportedSchema: true,
        error: `Unsupported future save schema version (${state.meta.schemaVersion}); supported versions are 1–${MAX_SUPPORTED_SCHEMA_VERSION}.`
      };
    }
  }
  // Territorial, war & occupation referential invariants (when livingRealm is present)
  if (state.livingRealm && typeof state.livingRealm === 'object') {
    const lr = state.livingRealm;
    if (lr.settlementStates && typeof lr.settlementStates === 'object') {
      for (const [sid, st] of Object.entries(lr.settlementStates)) {
        if (!st || typeof st !== 'object') {
          return { ok: false, corrupt: true, unsupportedSchema: false, error: `Corrupted settlement state record "${sid}".` };
        }
        if (st.ownerPolityId !== undefined && (typeof st.ownerPolityId !== 'string' || !st.ownerPolityId.trim())) {
          return { ok: false, corrupt: true, unsupportedSchema: false, error: `Corrupted ownerPolityId on settlement "${sid}".` };
        }
        if (st.occupation && typeof st.occupation === 'object') {
          if (!st.occupation.occupierPolityId || st.occupation.occupierPolityId === st.ownerPolityId) {
            return { ok: false, corrupt: true, unsupportedSchema: false, error: `Corrupted occupation record on settlement "${sid}".` };
          }
        }
      }
    }
    if (lr.activeWars !== undefined) {
      if (!Array.isArray(lr.activeWars)) {
        return { ok: false, corrupt: true, unsupportedSchema: false, error: 'Corrupted activeWars field: expected array.' };
      }
      const seenWarIds = new Set();
      for (const w of lr.activeWars) {
        if (!w || typeof w !== 'object' || !w.id || seenWarIds.has(w.id) || !Array.isArray(w.attackers) || !Array.isArray(w.defenders)) {
          return { ok: false, corrupt: true, unsupportedSchema: false, error: `Corrupted active war entry "${w?.id || 'unknown'}".` };
        }
        seenWarIds.add(w.id);
      }
    }
  }
  return { ok: true, corrupt: false, unsupportedSchema: false };
}

function decodeAndVerifyRecord(rec, slotId, sourceLabel = 'storage') {
  if (!rec || typeof rec !== 'object') {
    return { ok: false, slotId, record: null, corrupt: true, unsupportedSchema: false, error: `Corrupted save data in ${sourceLabel}: empty record.` };
  }
  const hasStateJson = typeof rec.stateJson === 'string';
  const rawJson = hasStateJson
    ? rec.stateJson
    : (typeof rec.data === 'string' ? rec.data : null);

  let unverifiedLegacy = false;
  if (rawJson !== null) {
    if (typeof rec.payloadDigest === 'string' && rec.payloadDigest.length > 0) {
      const actualDigest = computePayloadDigest(rawJson);
      if (actualDigest !== rec.payloadDigest) {
        return {
          ok: false,
          slotId,
          record: null,
          corrupt: true,
          digestMismatch: true,
          unsupportedSchema: false,
          error: `Corrupted save data in slot "${slotId}": payloadDigest mismatch (expected ${rec.payloadDigest}, computed ${actualDigest}).`
        };
      }
    } else {
      unverifiedLegacy = true;
    }
  } else {
    unverifiedLegacy = true;
  }

  let state;
  try {
    state = rawJson !== null ? JSON.parse(rawJson) : rec.state;
  } catch (parseErr) {
    return {
      ok: false,
      slotId,
      record: null,
      corrupt: true,
      unsupportedSchema: false,
      error: `Corrupted save data in ${sourceLabel}: ${parseErr?.message || 'Invalid JSON'}`
    };
  }

  const validation = validateCampaignState(state);
  if (!validation.ok) {
    return {
      ok: false,
      slotId,
      record: null,
      corrupt: validation.corrupt,
      unsupportedSchema: validation.unsupportedSchema,
      error: validation.error
    };
  }

  const dataStr = rawJson !== null ? rawJson : JSON.stringify(state);
  return {
    ...rec,
    ok: true,
    state,
    data: dataStr,
    ...(unverifiedLegacy ? { unverifiedLegacy: true } : {})
  };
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
      return { ok: false, slotId, corrupt: true, error: `Failed to parse campaign JSON string: ${err?.message || String(err)}` };
    }
  }

  const validation = validateCampaignState(simState);
  if (!validation.ok) {
    return {
      ok: false,
      slotId,
      corrupt: validation.corrupt,
      unsupportedSchema: validation.unsupportedSchema,
      error: validation.error
    };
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

  // Persist canonical stateJson once (avoid duplicate `data` copy that doubles storage quota usage)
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
    schemaVersion: simState.meta?.schemaVersion ?? 5,
    dailyChecksum: simState.meta?.lastDailyChecksum || null,
    invariantOk: simState.meta?.lastInvariantStatus?.ok !== false,
    payloadDigest: computePayloadDigest(stateJson),
    stateJson
  };

  if (!storageOverride) {
    try {
      const db = await openDB();
      if (db) {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const os = tx.objectStore(STORE_NAME);
          if (slotId !== 'last_good') {
            const getReq = os.get(slotId);
            getReq.onsuccess = () => {
              if (getReq.result && typeof getReq.result === 'object') {
                os.put({ ...getReq.result, slotId: 'last_good', backupFromSlot: slotId });
              }
              os.put(record);
            };
            getReq.onerror = () => os.put(record);
          } else {
            os.put(record);
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
          tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
        });
        // Best-effort mirror of the latest autosave into localStorage so Quick Load always has
        // instant localStorage access without ever failing the primary IndexedDB write.
        if (slotId === 'autosave' && typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
          try {
            const key = `bw_save_${slotId}`;
            const prev = typeof localStorage.getItem === 'function' ? localStorage.getItem(key) : null;
            if (prev) {
              try { localStorage.setItem(LAST_GOOD_KEY, prev); } catch {}
            }
            localStorage.setItem(key, JSON.stringify(record));
          } catch {}
        }
        return { ok: true, slotId, timestamp: record.timestamp, backend: 'indexeddb', payloadDigest: record.payloadDigest };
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
        if (rec) {
          return decodeAndVerifyRecord(rec, slotId, 'IndexedDB');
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
        return decodeAndVerifyRecord(rec, slotId, `slot "${slotId}"`);
      } catch (parseErr) {
        return { ok: false, slotId, record: null, corrupt: true, unsupportedSchema: false, error: `Corrupted save data in slot "${slotId}": ${parseErr?.message || 'Parse error'}` };
      }
    }
  }
  return null;
}

/**
 * Load the latest campaign autosave snapshot, checking localStorage (`bw_save_autosave`)
 * directly and comparing against IndexedDB (`autosave`) so Quick Load always restores the
 * newest verified autosave state.
 */
export async function loadLatestAutosave(optionsOrStorage = null) {
  const storageOverride = resolveStorageOverride(optionsOrStorage);
  const store = storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);

  let localResult = null;
  if (store && typeof store.getItem === 'function') {
    try {
      const raw = store.getItem('bw_save_autosave');
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          localResult = {
            ...decodeAndVerifyRecord(parsed, 'autosave', 'localStorage autosave'),
            backend: 'localStorage'
          };
        } catch (parseErr) {
          localResult = {
            ok: false,
            slotId: 'autosave',
            record: null,
            corrupt: true,
            unsupportedSchema: false,
            backend: 'localStorage',
            error: `Corrupted autosave in localStorage: ${parseErr?.message || 'Parse error'}`
          };
        }
      }
    } catch (err) {
      localResult = {
        ok: false,
        slotId: 'autosave',
        record: null,
        backend: 'localStorage',
        error: `localStorage read failed: ${err?.message || String(err)}`
      };
    }
  }

  let idbResult = null;
  if (!storageOverride) {
    try {
      const db = await openDB();
      if (db) {
        const rec = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get('autosave');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        if (rec) {
          idbResult = {
            ...decodeAndVerifyRecord(rec, 'autosave', 'IndexedDB autosave'),
            backend: 'indexeddb'
          };
        }
      }
    } catch {
      // Ignore IndexedDB errors when localStorage fallback is available
    }
  }

  if (localResult?.ok && idbResult?.ok) {
    const localTs = Date.parse(localResult.timestamp || localResult.savedAt || '') || 0;
    const idbTs = Date.parse(idbResult.timestamp || idbResult.savedAt || '') || 0;
    return idbTs > localTs ? idbResult : localResult;
  }
  if (localResult?.ok) return localResult;
  if (idbResult?.ok) return idbResult;
  return localResult || idbResult || null;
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
  let deletedFromIdb = false;
  let deletedFromLs = false;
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
        deletedFromIdb = true;
      }
    } catch {}
  }
  const store = storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (store && typeof store.removeItem === 'function') {
    try {
      store.removeItem(`bw_save_${slotId}`);
      deletedFromLs = true;
    } catch (err) {
      if (!deletedFromIdb) {
        return { ok: false, slotId, error: err?.message || 'Delete failed' };
      }
    }
  }
  if (deletedFromIdb || deletedFromLs) {
    return { ok: true, slotId, backend: deletedFromIdb ? 'indexeddb' : 'localStorage' };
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

export function exportSaveToJSONFile(simStateOrJson, filename = null, options = {}) {
  const payload = typeof simStateOrJson === 'string'
    ? simStateOrJson
    : JSON.stringify(simStateOrJson, null, 2);
  const mimeType = 'application/json';
  const blob = new Blob([payload], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const day = typeof simStateOrJson === 'object' && simStateOrJson?.meta
    ? (simStateOrJson.meta.totalDaysElapsed || 0) + 1
    : 1;
  const resolvedName = filename || `black-warrant-day-${day}.json`;
  a.href = url;
  a.download = resolvedName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Defer revocation so browsers finish initiating the Blob download asynchronously
  const revokeDelayMs = Number.isFinite(options?.revokeDelayMs) ? Math.max(0, options.revokeDelayMs) : 1000;
  setTimeout(() => {
    try { URL.revokeObjectURL(url); } catch {}
  }, revokeDelayMs);
  return { filename: resolvedName, mimeType, bytes: blob.size, url };
}

export const triggerJsonExport = exportSaveToJSONFile;

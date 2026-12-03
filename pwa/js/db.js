import { createInitialSeedBundle } from "./seed.js";

const DB_NAME = "machinax_pwa_db";
const DB_VERSION = 1;
const STORE_KEY = "ledger_state";

const memoryFallback = new Map();

function hasIndexedDb() {
  return typeof globalThis.indexedDB !== "undefined";
}

function openDb() {
  return new Promise((resolve, reject) => {
    const req = globalThis.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KEY)) {
        db.createObjectStore(STORE_KEY);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadRawState() {
  if (!hasIndexedDb()) {
    return memoryFallback.get("root") || null;
  }
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_KEY, "readonly");
      const store = tx.objectStore(STORE_KEY);
      const req = store.get("root");
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return memoryFallback.get("root") || null;
  }
}

export async function saveRawState(state) {
  const clone = structuredClone(state);
  memoryFallback.set("root", clone);
  if (!hasIndexedDb()) return;
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_KEY, "readwrite");
      const store = tx.objectStore(STORE_KEY);
      const req = store.put(clone, "root");
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback remains in memory if storage quota or private mode restricts IndexedDB
  }
}

export async function ensureSeededState() {
  let state = await loadRawState();
  if (!state || !state.platformConfig || !Array.isArray(state.machines) || state.machines.length === 0) {
    const seed = await createInitialSeedBundle();
    state = {
      ...seed,
      session: {
        activeUserId: null,
        activeAdminId: null
      }
    };
    await saveRawState(state);
  }
  return state;
}

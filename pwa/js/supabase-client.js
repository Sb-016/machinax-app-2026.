const PLACEHOLDER_URLS = new Set(["", "YOUR_SUPABASE_PROJECT_URL"]);
const PLACEHOLDER_KEYS = new Set(["", "YOUR_SUPABASE_PUBLISHABLE_KEY"]);

let cachedConfig = null;
let cachedClient = null;
let lastSupabaseError = "";

export function getLastSupabaseError() {
  return lastSupabaseError;
}

function isValidHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

export function validateSupabaseConfig(cfg) {
  const url = String(cfg?.supabaseUrl || "").trim().replace(/\/+$/, "");
  const key = String(cfg?.supabasePublishableKey || "").trim();
  const isValidUrl =
    url.length > 0 &&
    !PLACEHOLDER_URLS.has(url) &&
    isValidHttpsUrl(url);
  const isValidKey =
    key.length >= 20 &&
    !PLACEHOLDER_KEYS.has(key) &&
    !key.includes("service_role") &&
    !key.startsWith("sb_secret_");
  return {
    supabaseUrl: url,
    supabasePublishableKey: key,
    isConfigured: isValidUrl && isValidKey
  };
}

function getConfigCandidatePaths() {
  const candidates = [];
  try {
    const relativeToModule = new URL("../config.json", import.meta.url).href;
    if (relativeToModule && !candidates.includes(relativeToModule)) {
      candidates.push(relativeToModule);
    }
  } catch {
    // Fallback to document-relative and root-relative paths below.
  }
  for (const fallback of ["./config.json", "/config.json"]) {
    if (!candidates.includes(fallback)) {
      candidates.push(fallback);
    }
  }
  return candidates;
}

export async function loadSupabaseConfig({ forceReload = false } = {}) {
  if (cachedConfig?.isConfigured && !forceReload) return cachedConfig;
  if (typeof fetch !== "function") {
    return validateSupabaseConfig({});
  }

  lastSupabaseError = "";
  for (const configUrl of getConfigCandidatePaths()) {
    try {
      const res = await fetch(configUrl, {
        cache: "no-store",
        headers: { Accept: "application/json" }
      });
      if (!res.ok) {
        lastSupabaseError = `Config request ${configUrl} returned HTTP ${res.status}.`;
        continue;
      }
      const rawText = typeof res.text === "function" ? await res.text() : JSON.stringify(await res.json());
      const cleanText = String(rawText || "").replace(/^\uFEFF/, "").trim();
      const json = JSON.parse(cleanText);
      const validated = validateSupabaseConfig(json);
      if (validated.isConfigured) {
        cachedConfig = validated;
        lastSupabaseError = "";
        return cachedConfig;
      }
      lastSupabaseError = "Invalid or missing Supabase URL / Publishable Key in config.json.";
    } catch (err) {
      lastSupabaseError = `Failed to load Supabase config from ${configUrl}: ${err?.message || err}`;
      console.warn(lastSupabaseError);
    }
  }

  return validateSupabaseConfig({});
}

function loadUmdScript(src) {
  return new Promise((resolve, reject) => {
    if (typeof globalThis.supabase?.createClient === "function") {
      resolve(globalThis.supabase);
      return;
    }
    if (typeof document === "undefined") {
      reject(new Error("Document unavailable for UMD fallback."));
      return;
    }
    const existing = document.querySelector(`script[data-supabase-sdk="${src}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(globalThis.supabase), { once: true });
      existing.addEventListener("error", () => reject(new Error(`Failed loading ${src}`)), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.dataset.supabaseSdk = src;
    script.onload = () => {
      if (typeof globalThis.supabase?.createClient === "function") {
        resolve(globalThis.supabase);
      } else {
        reject(new Error(`UMD loaded from ${src} but createClient was missing.`));
      }
    };
    script.onerror = () => reject(new Error(`Script load failed for ${src}.`));
    document.head.appendChild(script);
  });
}

async function importSupabaseModule() {
  const esmUrls = [
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm",
    "https://esm.sh/@supabase/supabase-js@2"
  ];
  let lastError = null;

  for (const cdnUrl of esmUrls) {
    try {
      const mod = await import(cdnUrl);
      if (typeof mod?.createClient === "function") {
        return mod;
      }
    } catch (err) {
      lastError = err;
      console.warn(`Failed to load Supabase ESM SDK from ${cdnUrl}:`, err);
    }
  }

  const umdUrls = [
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js",
    "https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.js"
  ];
  for (const umdUrl of umdUrls) {
    try {
      const umdMod = await loadUmdScript(umdUrl);
      if (typeof umdMod?.createClient === "function") {
        return umdMod;
      }
    } catch (err) {
      lastError = err;
      console.warn(`Failed to load Supabase UMD SDK from ${umdUrl}:`, err);
    }
  }

  throw lastError || new Error("Unable to load Supabase SDK from CDN.");
}

export async function getSupabaseClient({ forceReload = false } = {}) {
  if (cachedClient && !forceReload) return cachedClient;
  const cfg = await loadSupabaseConfig({ forceReload });
  if (!cfg.isConfigured) {
    return null;
  }
  try {
    const mod = await importSupabaseModule();
    cachedClient = mod.createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: "machinax-supabase-auth"
      }
    });
    lastSupabaseError = "";
    return cachedClient;
  } catch (err) {
    lastSupabaseError = `Supabase client initialization failed: ${err?.message || err}`;
    console.error(lastSupabaseError, err);
    return null;
  }
}

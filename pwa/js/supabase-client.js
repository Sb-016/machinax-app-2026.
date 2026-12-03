const PLACEHOLDER_URL = "YOUR_SUPABASE_PROJECT_URL";
const PLACEHOLDER_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";

let cachedConfig = null;
let cachedClient = null;

export function validateSupabaseConfig(cfg) {
  const url = String(cfg?.supabaseUrl || "").trim().replace(/\/+$/, "");
  const key = String(cfg?.supabasePublishableKey || "").trim();
  const isValidUrl =
    url.length > 0 &&
    url !== PLACEHOLDER_URL &&
    /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(url);
  const isValidKey =
    key.length >= 20 &&
    key !== PLACEHOLDER_KEY &&
    !key.includes("service_role") &&
    !key.startsWith("sb_secret_");
  return {
    supabaseUrl: url,
    supabasePublishableKey: key,
    isConfigured: isValidUrl && isValidKey
  };
}

export async function loadSupabaseConfig() {
  if (cachedConfig) return cachedConfig;
  if (typeof fetch !== "function") {
    cachedConfig = validateSupabaseConfig({});
    return cachedConfig;
  }
  try {
    const res = await fetch("./config.json", { cache: "no-store" });
    if (!res.ok) {
      cachedConfig = validateSupabaseConfig({});
      return cachedConfig;
    }
    const json = await res.json();
    cachedConfig = validateSupabaseConfig(json);
    return cachedConfig;
  } catch {
    cachedConfig = validateSupabaseConfig({});
    return cachedConfig;
  }
}

export async function getSupabaseClient() {
  if (cachedClient) return cachedClient;
  const cfg = await loadSupabaseConfig();
  if (!cfg.isConfigured) {
    return null;
  }
  const mod = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  cachedClient = mod.createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
  return cachedClient;
}

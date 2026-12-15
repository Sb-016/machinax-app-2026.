import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pwaRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(pwaRoot, "..");

import {
  calculateEarningsBreakdown,
  escapeHtml,
  normalizeKenyanPhone,
  parseMpesaInput
} from "../js/security.js";
import { initialMachines } from "../js/seed.js";
import { getLastSupabaseError, loadSupabaseConfig, validateSupabaseConfig } from "../js/supabase-client.js";
import { repository, resolvePostAuthRoute } from "../js/repository.js";
import {
  renderAuthScreen,
  renderCalculatorScreen,
  renderHomeScreen,
  renderMachineDetailScreen,
  renderMarketplaceScreen,
  renderMyMachinesScreen,
  renderPurchaseConfirmScreen
} from "../js/screens-member.js";
import {
  renderDepositScreen,
  renderLegalScreen,
  renderNotificationsScreen,
  renderProfileScreen,
  renderReferralsScreen,
  renderSecurityScreen,
  renderSupportScreen,
  renderTransactionsScreen,
  renderVerificationScreen,
  renderWalletScreen,
  renderWithdrawScreen
} from "../js/screens-wallet-profile.js";
import {
  renderAdminDashboardScreen,
  renderAdminLoginScreen
} from "../js/screens-admin.js";

test("manifest.json is valid for standalone Android Chrome PWA install", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(pwaRoot, "manifest.json"), "utf8"));
  assert.equal(manifest.name, "MACHINAX");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.theme_color, "#060A08");
  for (const icon of manifest.icons) {
    const iconPath = path.join(pwaRoot, icon.src.replace(/^\.\//, ""));
    assert.ok(fs.existsSync(iconPath), `Missing manifest icon: ${icon.src}`);
  }
});

test("sw.js CORE_ASSETS entries all exist on disk, uses v14 network-first JS/config, and db.js is removed", () => {
  const swText = fs.readFileSync(path.join(pwaRoot, "sw.js"), "utf8");
  assert.ok(swText.includes('const CACHE_VERSION = "machinax-pwa-v14"'));
  assert.ok(swText.includes('url.pathname.endsWith(".js")'));
  const match = swText.match(/const CORE_ASSETS = \[([\s\S]*?)\];/);
  assert.ok(match, "CORE_ASSETS array must exist in sw.js");
  const entries = [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(entries.includes("./config.json"));
  assert.ok(entries.includes("./js/supabase-client.js"));
  assert.ok(!entries.includes("./js/db.js"));
  for (const rel of entries) {
    if (rel === "./") continue;
    const full = path.join(pwaRoot, rel.replace(/^\.\//, ""));
    assert.ok(fs.existsSync(full), `Missing precache asset in sw.js: ${rel}`);
  }
});

test("pwa/config.json is valid JSON, never leaks secret keys, and loadSupabaseConfig resolves subpath-safe config.json with BOM safety", async () => {
  const raw = JSON.parse(fs.readFileSync(path.join(pwaRoot, "config.json"), "utf8"));
  assert.equal(typeof raw.supabaseUrl, "string");
  assert.equal(typeof raw.supabasePublishableKey, "string");
  assert.equal(validateSupabaseConfig({ supabaseUrl: "", supabasePublishableKey: "" }).isConfigured, false);
  assert.equal(
    validateSupabaseConfig({
      supabaseUrl: "https://abcdefg.supabase.co",
      supabasePublishableKey: "sb_secret_12345678901234567890"
    }).isConfigured,
    false
  );
  assert.equal(
    validateSupabaseConfig({
      supabaseUrl: "https://abcdefg.supabase.co",
      supabasePublishableKey: "sb_publishable_valid_key_1234567890"
    }).isConfigured,
    true
  );

  const fetchedUrls = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    fetchedUrls.push(String(url));
    return {
      ok: true,
      text: async () => '\uFEFF{"supabaseUrl":"https://abcdefg.supabase.co","supabasePublishableKey":"sb_publishable_valid_key_1234567890"}'
    };
  };
  try {
    const loaded = await loadSupabaseConfig({ forceReload: true });
    assert.equal(loaded.isConfigured, true);
    assert.ok(
      fetchedUrls[0].endsWith("/pwa/config.json") || fetchedUrls[0] === "./config.json",
      `Expected module/document-relative config URL first, got: ${fetchedUrls[0]}`
    );
    assert.equal(getLastSupabaseError(), "");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("GitHub Pages workflow, .nojekyll, root fallback index.html, and relative manifest paths are configured", () => {
  const workflowPath = path.join(repoRoot, ".github", "workflows", "deploy-pages.yml");
  assert.ok(fs.existsSync(workflowPath), "Missing .github/workflows/deploy-pages.yml");
  const workflow = fs.readFileSync(workflowPath, "utf8");
  assert.ok(workflow.includes('path: "pwa"'));
  assert.ok(workflow.includes("actions/configure-pages@v5"));
  assert.ok(workflow.includes("actions/upload-pages-artifact@v3"));
  assert.ok(workflow.includes("actions/deploy-pages@v4"));

  assert.ok(fs.existsSync(path.join(pwaRoot, ".nojekyll")), "Missing pwa/.nojekyll");

  const rootIndexPath = path.join(repoRoot, "index.html");
  assert.ok(fs.existsSync(rootIndexPath), "Missing root index.html fallback");
  const rootIndex = fs.readFileSync(rootIndexPath, "utf8");
  assert.ok(rootIndex.includes("./pwa/"));
  assert.ok(rootIndex.includes("window.location.search + window.location.hash"));

  const manifest = JSON.parse(fs.readFileSync(path.join(pwaRoot, "manifest.json"), "utf8"));
  assert.equal(manifest.start_url, "./index.html");
  assert.equal(manifest.scope, "./");

  const adminHtmlEntry = path.join(pwaRoot, "admin.html");
  assert.ok(fs.existsSync(adminHtmlEntry), "Missing pwa/admin.html direct admin launcher");
  const adminEntryText = fs.readFileSync(adminHtmlEntry, "utf8");
  assert.ok(adminEntryText.includes("./index.html"));
  assert.ok(adminEntryText.includes("#admin"));
});

test("supabase/schema.sql defines all tables, RLS policies, valid PL/pgSQL blocks, and zero demo users", () => {
  const sql = fs.readFileSync(path.join(repoRoot, "supabase", "schema.sql"), "utf8");
  for (const tbl of [
    "public.profiles",
    "public.wallets",
    "public.platform_config",
    "public.machines",
    "public.user_machines",
    "public.transactions",
    "public.deposits",
    "public.withdrawals",
    "public.referrals",
    "public.notifications",
    "public.support_tickets",
    "public.announcements",
    "public.audit_logs"
  ]) {
    assert.ok(sql.includes(tbl), `Missing table ${tbl}`);
    assert.ok(sql.includes(`alter table ${tbl} enable row level security`), `Missing RLS on ${tbl}`);
  }
  assert.ok(!sql.includes("Wanjiku Kamau"));
  assert.ok(!/daraja/i.test(sql), "Daraja references should be removed from schema.sql");
  assert.ok(sql.includes("0748185616"));
  assert.ok(sql.includes("payment_gateway_configured boolean not null default false"));
  assert.ok(!sql.includes("$$"), "Use explicit $sql$/$fn$ dollar-quote delimiters instead of $$");

  const fnRegex = /create\s+or\s+replace\s+function\s+(public\.\w+)\s*\([\s\S]*?\)\s*returns[\s\S]*?language\s+(sql|plpgsql)[\s\S]*?as\s+(\$(?:sql|fn)\$)([\s\S]*?)\3\s*;/gi;
  const fns = [...sql.matchAll(fnRegex)];
  assert.equal(fns.length, 22, "Expected all 22 database functions to match balanced $sql$/$fn$ delimiters");
  const fnNames = new Set(fns.map((f) => f[1]));
  for (const requiredFn of [
    "public.prevent_immutable_record_mutation",
    "public.submit_manual_deposit",
    "public.admin_approve_deposit",
    "public.admin_reject_deposit",
    "public.admin_mark_deposit_failed",
    "public.admin_update_user_balance",
    "public.admin_review_kyc",
    "public.admin_update_member_profile",
    "public.admin_list_members"
  ]) {
    assert.ok(fnNames.has(requiredFn), `Missing RPC ${requiredFn}`);
  }
  assert.ok(sql.includes("lower(trim(role))"));
  assert.ok(sql.includes("mpesa_sms_message text not null default ''"));
  assert.ok(sql.includes("supabase_realtime"));
  assert.ok(sql.includes("check (verification_status in ('UNVERIFIED', 'VERIFIED', 'REJECTED'))"), "verification_status check must exclude PENDING_REVIEW");
  assert.ok(sql.includes("idx_deposits_verified_code_unique"));
  assert.ok(sql.includes("idx_transactions_deposit_id_unique"));
  assert.ok(sql.includes("trg_immutable_transactions"));
  assert.ok(sql.includes("trg_immutable_audit_logs"));

  let totalRaiseCount = 0;
  for (const [, fnName, lang, delim, body] of fns) {
    assert.equal(delim, lang === "sql" ? "$sql$" : "$fn$", `${fnName} delimiter mismatch`);
    const cleaned = body.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
    const raisesInFn = (cleaned.match(/\braise\s+exception\b/gi) || []).length;
    totalRaiseCount += raisesInFn;
    if (lang === "plpgsql") {
      const begins = (cleaned.match(/\bbegin\b/gi) || []).length;
      const cases = (cleaned.match(/\bcase\b/gi) || []).length;
      const endIfs = (cleaned.match(/\bend\s+if\b/gi) || []).length;
      const endLoops = (cleaned.match(/\bend\s+loop\b/gi) || []).length;
      const endsPlain = (cleaned.match(/\bend\b/gi) || []).length - endIfs - endLoops;
      const ifsOnly = (cleaned.match(/\bif\b/gi) || []).length - endIfs;
      const loopsOnly = (cleaned.match(/\bloop\b/gi) || []).length - endLoops;
      assert.equal(begins + cases, endsPlain, `${fnName} BEGIN/CASE/END mismatch`);
      assert.equal(ifsOnly, endIfs, `${fnName} IF/END IF mismatch`);
      assert.equal(loopsOnly, endLoops, `${fnName} LOOP/END LOOP mismatch`);
    } else {
      assert.equal(raisesInFn, 0, `SQL function ${fnName} must not contain RAISE`);
    }
  }
  const allRaisesInFile = (sql.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''").match(/\braise\b/gi) || []).length;
  assert.equal(totalRaiseCount, allRaisesInFile, "Every RAISE statement must live inside a valid PL/pgSQL function block");

  const sqlNoComments = sql.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
  assert.ok(!/\b(drop\s+table|drop\s+column|truncate|delete\s+from)\b/i.test(sqlNoComments), "schema.sql must never contain destructive DROP TABLE, DROP COLUMN, TRUNCATE, or DELETE statements");
});

test("incremental migration 20261205_admin_portal_upgrade.sql is transactional, non-destructive, and syntactically valid", () => {
  const migPath = path.join(repoRoot, "supabase", "migrations", "20261205_admin_portal_upgrade.sql");
  assert.ok(fs.existsSync(migPath), "Missing incremental migration script");
  const mig = fs.readFileSync(migPath, "utf8");
  assert.ok(/^\s*begin;/m.test(mig), "Migration must wrap changes in BEGIN;");
  assert.ok(/\bcommit;\s*$/m.test(mig), "Migration must end with COMMIT;");
  assert.ok(!mig.includes("$$"), "Use $fn$ delimiters instead of $$");

  const migNoComments = mig.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
  assert.ok(!/\b(drop\s+table|drop\s+column|truncate|delete\s+from)\b/i.test(migNoComments), "Migration must contain zero destructive statements");

  const fnRegex = /create\s+or\s+replace\s+function\s+(public\.\w+)\s*\([\s\S]*?\)\s*returns[\s\S]*?language\s+(sql|plpgsql)[\s\S]*?as\s+(\$(?:sql|fn)\$)([\s\S]*?)\3\s*;/gi;
  const fns = [...mig.matchAll(fnRegex)];
  assert.equal(fns.length, 10, "Expected all 10 helper and RPC functions (4 SQL + 6 PL/pgSQL) in incremental migration");
  const migFnNames = new Set(fns.map((f) => f[1]));
  for (const requiredFn of [
    "public.current_user_role",
    "public.is_admin",
    "public.is_finance_admin",
    "public.is_operations_admin",
    "public.prevent_immutable_record_mutation",
    "public.submit_manual_deposit",
    "public.admin_approve_deposit",
    "public.admin_reject_deposit",
    "public.admin_mark_deposit_failed",
    "public.admin_update_user_balance"
  ]) {
    assert.ok(migFnNames.has(requiredFn), `Missing function ${requiredFn} in migration`);
  }
  assert.ok(mig.includes("grant execute on function public.submit_manual_deposit(numeric, text, text) to authenticated, service_role;"));
  assert.ok(mig.includes("notify pgrst, 'reload schema';"));

  let totalRaiseCount = 0;
  for (const [, fnName, lang, delim, body] of fns) {
    assert.equal(delim, lang === "sql" ? "$sql$" : "$fn$", `${fnName} delimiter mismatch`);
    const cleaned = body.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
    const raisesInFn = (cleaned.match(/\braise\s+exception\b/gi) || []).length;
    totalRaiseCount += raisesInFn;
    if (lang === "plpgsql") {
      const begins = (cleaned.match(/\bbegin\b/gi) || []).length;
      const cases = (cleaned.match(/\bcase\b/gi) || []).length;
      const endIfs = (cleaned.match(/\bend\s+if\b/gi) || []).length;
      const endLoops = (cleaned.match(/\bend\s+loop\b/gi) || []).length;
      const endsPlain = (cleaned.match(/\bend\b/gi) || []).length - endIfs - endLoops;
      const ifsOnly = (cleaned.match(/\bif\b/gi) || []).length - endIfs;
      const loopsOnly = (cleaned.match(/\bloop\b/gi) || []).length - endLoops;
      assert.equal(begins + cases, endsPlain, `${fnName} BEGIN/CASE/END mismatch`);
      assert.equal(ifsOnly, endIfs, `${fnName} IF/END IF mismatch`);
      assert.equal(loopsOnly, endLoops, `${fnName} LOOP/END LOOP mismatch`);
    } else {
      assert.equal(raisesInFn, 0, `SQL helper ${fnName} must not contain RAISE`);
    }
  }
  const allRaisesInMig = (migNoComments.match(/\braise\b/gi) || []).length;
  assert.equal(totalRaiseCount, allRaisesInMig, "Every RAISE in migration must be inside a valid PL/pgSQL function");
});

test("incremental migration 20261206_admin_kyc_review.sql is transactional, non-destructive, and syntactically valid", () => {
  const migPath = path.join(repoRoot, "supabase", "migrations", "20261206_admin_kyc_review.sql");
  assert.ok(fs.existsSync(migPath), "Missing KYC review migration script");
  const mig = fs.readFileSync(migPath, "utf8");
  assert.ok(/^\s*begin;/m.test(mig));
  assert.ok(/\bcommit;\s*$/m.test(mig));
  assert.ok(!mig.includes("$$"));

  const migNoComments = mig.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
  assert.ok(!/\b(drop\s+table|drop\s+column|truncate|delete\s+from)\b/i.test(migNoComments));

  const fnRegex = /create\s+or\s+replace\s+function\s+(public\.\w+)\s*\([\s\S]*?\)\s*returns[\s\S]*?language\s+(sql|plpgsql)[\s\S]*?as\s+(\$(?:sql|fn)\$)([\s\S]*?)\3\s*;/gi;
  const fns = [...mig.matchAll(fnRegex)];
  assert.equal(fns.length, 2, "Expected guard_profile_sensitive_columns and admin_review_kyc in KYC migration");
  const fnNames = new Set(fns.map((f) => f[1]));
  assert.ok(fnNames.has("public.guard_profile_sensitive_columns"));
  assert.ok(fnNames.has("public.admin_review_kyc"));
  assert.ok(mig.includes("grant execute on function public.admin_review_kyc(uuid, text, text) to authenticated, service_role;"));
  assert.ok(mig.includes("notify pgrst, 'reload schema';"));

  let totalRaiseCount = 0;
  for (const [, fnName, lang, delim, body] of fns) {
    assert.equal(lang, "plpgsql");
    assert.equal(delim, "$fn$", `${fnName} delimiter mismatch`);
    const cleaned = body.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
    totalRaiseCount += (cleaned.match(/\braise\s+exception\b/gi) || []).length;
    const begins = (cleaned.match(/\bbegin\b/gi) || []).length;
    const cases = (cleaned.match(/\bcase\b/gi) || []).length;
    const endIfs = (cleaned.match(/\bend\s+if\b/gi) || []).length;
    const endLoops = (cleaned.match(/\bend\s+loop\b/gi) || []).length;
    const endsPlain = (cleaned.match(/\bend\b/gi) || []).length - endIfs - endLoops;
    const ifsOnly = (cleaned.match(/\bif\b/gi) || []).length - endIfs;
    const loopsOnly = (cleaned.match(/\bloop\b/gi) || []).length - endLoops;
    assert.equal(begins + cases, endsPlain, `${fnName} BEGIN/CASE/END mismatch`);
    assert.equal(ifsOnly, endIfs, `${fnName} IF/END IF mismatch`);
    assert.equal(loopsOnly, endLoops, `${fnName} LOOP/END LOOP mismatch`);
  }
  const allRaisesInMig = (migNoComments.match(/\braise\b/gi) || []).length;
  assert.equal(totalRaiseCount, allRaisesInMig);
});

test("incremental migration 20261209_admin_full_access_realtime.sql is transactional, non-destructive, and syntactically valid", () => {
  const migPath = path.join(repoRoot, "supabase", "migrations", "20261209_admin_full_access_realtime.sql");
  assert.ok(fs.existsSync(migPath), "Missing 20261209 admin full access & realtime migration");
  const mig = fs.readFileSync(migPath, "utf8");
  assert.ok(/^\s*begin;/m.test(mig));
  assert.ok(/\bcommit;\s*$/m.test(mig));
  assert.ok(!mig.includes("$$"));

  const migNoComments = mig.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
  assert.ok(!/\b(drop\s+table|drop\s+column|truncate|delete\s+from)\b/i.test(migNoComments));

  const fnRegex = /create\s+or\s+replace\s+function\s+(public\.\w+)\s*\([\s\S]*?\)\s*returns[\s\S]*?language\s+(sql|plpgsql)[\s\S]*?as\s+(\$(?:sql|fn)\$)([\s\S]*?)\3\s*;/gi;
  const fns = [...mig.matchAll(fnRegex)];
  assert.equal(fns.length, 3, "Expected guard_profile_sensitive_columns, submit_manual_deposit, and admin_update_member_profile");
  const fnNames = new Set(fns.map((f) => f[1]));
  assert.ok(fnNames.has("public.guard_profile_sensitive_columns"));
  assert.ok(fnNames.has("public.submit_manual_deposit"));
  assert.ok(fnNames.has("public.admin_update_member_profile"));
  assert.ok(mig.includes("check (verification_status in ('UNVERIFIED', 'VERIFIED', 'REJECTED'))"));
  assert.ok(mig.includes("grant execute on function public.submit_manual_deposit(numeric, text, text, text) to authenticated, service_role;"));
  assert.ok(mig.includes("grant execute on function public.admin_update_member_profile(uuid, text, text, text, text, text, boolean, text, text) to authenticated, service_role;"));
  assert.ok(mig.includes("supabase_realtime"));
  assert.ok(mig.includes("notify pgrst, 'reload schema';"));

  let totalRaiseCount = 0;
  for (const [, fnName, lang, delim, body] of fns) {
    assert.equal(lang, "plpgsql");
    assert.equal(delim, "$fn$", `${fnName} delimiter mismatch`);
    const cleaned = body.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
    totalRaiseCount += (cleaned.match(/\braise\s+exception\b/gi) || []).length;
    const begins = (cleaned.match(/\bbegin\b/gi) || []).length;
    const cases = (cleaned.match(/\bcase\b/gi) || []).length;
    const endIfs = (cleaned.match(/\bend\s+if\b/gi) || []).length;
    const endLoops = (cleaned.match(/\bend\s+loop\b/gi) || []).length;
    const endsPlain = (cleaned.match(/\bend\b/gi) || []).length - endIfs - endLoops;
    const ifsOnly = (cleaned.match(/\bif\b/gi) || []).length - endIfs;
    const loopsOnly = (cleaned.match(/\bloop\b/gi) || []).length - endLoops;
    assert.equal(begins + cases, endsPlain, `${fnName} BEGIN/CASE/END mismatch`);
    assert.equal(ifsOnly, endIfs, `${fnName} IF/END IF mismatch`);
    assert.equal(loopsOnly, endLoops, `${fnName} LOOP/END LOOP mismatch`);
  }
  const allRaisesInMig = (migNoComments.match(/\braise\b/gi) || []).length;
  assert.equal(totalRaiseCount, allRaisesInMig);
});

test("incremental migration 20261215_admin_member_access_approval.sql is transactional, non-destructive, and syntactically valid", () => {
  const migPath = path.join(repoRoot, "supabase", "migrations", "20261215_admin_member_access_approval.sql");
  assert.ok(fs.existsSync(migPath), "Missing 20261215 admin member access & approval migration");
  const mig = fs.readFileSync(migPath, "utf8");
  assert.ok(/^\s*begin;/m.test(mig));
  assert.ok(/\bcommit;\s*$/m.test(mig));
  assert.ok(!mig.includes("$$"));

  const migNoComments = mig.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
  assert.ok(!/\b(drop\s+table|drop\s+column|truncate|delete\s+from)\b/i.test(migNoComments));

  const fnRegex = /create\s+or\s+replace\s+function\s+(public\.\w+)\s*\([\s\S]*?\)\s*returns[\s\S]*?language\s+(sql|plpgsql)[\s\S]*?as\s+(\$(?:sql|fn)\$)([\s\S]*?)\3\s*;/gi;
  const fns = [...mig.matchAll(fnRegex)];
  assert.equal(fns.length, 3, "Expected current_user_role, admin_review_kyc, and admin_list_members");
  const fnNames = new Set(fns.map((f) => f[1]));
  assert.ok(fnNames.has("public.current_user_role"));
  assert.ok(fnNames.has("public.admin_review_kyc"));
  assert.ok(fnNames.has("public.admin_list_members"));
  assert.ok(mig.includes("grant execute on function public.admin_review_kyc(uuid, text, text) to authenticated, service_role;"));
  assert.ok(mig.includes("grant execute on function public.admin_list_members() to authenticated, service_role;"));
  assert.ok(mig.includes("notify pgrst, 'reload schema';"));

  let totalRaiseCount = 0;
  for (const [, fnName, lang, delim, body] of fns) {
    assert.equal(delim, lang === "sql" ? "$sql$" : "$fn$", `${fnName} delimiter mismatch`);
    const cleaned = body.replace(/--[^\n]*/g, "").replace(/'(?:''|[^'])*'/g, "''");
    const raisesInFn = (cleaned.match(/\braise\s+exception\b/gi) || []).length;
    totalRaiseCount += raisesInFn;
    if (lang === "plpgsql") {
      const begins = (cleaned.match(/\bbegin\b/gi) || []).length;
      const cases = (cleaned.match(/\bcase\b/gi) || []).length;
      const endIfs = (cleaned.match(/\bend\s+if\b/gi) || []).length;
      const endLoops = (cleaned.match(/\bend\s+loop\b/gi) || []).length;
      const endsPlain = (cleaned.match(/\bend\b/gi) || []).length - endIfs - endLoops;
      const ifsOnly = (cleaned.match(/\bif\b/gi) || []).length - endIfs;
      const loopsOnly = (cleaned.match(/\bloop\b/gi) || []).length - endLoops;
      assert.equal(begins + cases, endsPlain, `${fnName} BEGIN/CASE/END mismatch`);
      assert.equal(ifsOnly, endIfs, `${fnName} IF/END IF mismatch`);
      assert.equal(loopsOnly, endLoops, `${fnName} LOOP/END LOOP mismatch`);
    } else {
      assert.equal(raisesInFn, 0);
    }
  }
  const allRaisesInMig = (migNoComments.match(/\braise\b/gi) || []).length;
  assert.equal(totalRaiseCount, allRaisesInMig);
});

test("resolvePostAuthRoute routes DB-verified admins to Admin Dashboard and normal members to Member Home", () => {
  const memberUser = { id: "u1", role: "member", isSuspended: false };
  const adminUser = { id: "a1", role: "super_admin", isSuspended: false };

  // Magic-link callback with DB admin role -> directly to Admin Dashboard
  assert.equal(
    resolvePostAuthRoute({
      user: adminUser,
      admin: adminUser,
      currentRoute: "home",
      explicitHash: "",
      hasAuthCallback: true,
      authEvent: "SIGNED_IN",
      isInitialLaunch: true
    }),
    "admin"
  );

  // Magic-link callback even with ?auth_portal=admin if DB role is member -> strictly Member Home
  assert.equal(
    resolvePostAuthRoute({
      user: memberUser,
      admin: null,
      currentRoute: "admin",
      explicitHash: "admin",
      hasAuthCallback: true,
      authEvent: "SIGNED_IN",
      isInitialLaunch: true
    }),
    "home"
  );

  // Admin clicking Back to inspect member app stays on home until re-authenticated
  assert.equal(
    resolvePostAuthRoute({
      user: adminUser,
      admin: adminUser,
      currentRoute: "home",
      explicitHash: "",
      hasAuthCallback: false,
      authEvent: "USER_UPDATED",
      isInitialLaunch: false
    }),
    "home"
  );

  // Recovery mode always stays in password reset screen
  assert.equal(
    resolvePostAuthRoute({
      user: adminUser,
      admin: adminUser,
      currentRoute: "admin",
      recoveryMode: true,
      hasAuthCallback: true,
      authEvent: "PASSWORD_RECOVERY"
    }),
    "auth"
  );
});

test("zero demo sign-in, fake balances, or visitor admin claim remain in UI and auth buttons stay responsive", () => {
  const authHtml = renderAuthScreen({ authTab: "login", canInstall: true, supabaseConfigured: true });
  assert.ok(!authHtml.includes("Demo Mode: One-Tap Sign In"));
  assert.ok(!authHtml.includes("Wanjiku"));
  const disconnectedAuthHtml = renderAuthScreen({ authTab: "login", canInstall: false, supabaseConfigured: false });
  assert.ok(disconnectedAuthHtml.includes("Supabase Not Connected"));
  assert.ok(!disconnectedAuthHtml.includes("disabled"));
  const adminHtml = renderAdminLoginScreen({
    user: null,
    supabaseConfigured: true,
    adminAuthError: "Rate limit reached"
  });
  assert.ok(!adminHtml.includes("Claim Super Admin"));
  assert.ok(!adminHtml.includes('type="password"'), "Admin login should not require an admin password field");
  assert.ok(adminHtml.includes("Rate limit reached"));
  assert.ok(adminHtml.includes("admin-go-member-login"));
  assert.ok(adminHtml.includes("copy-admin-link"));
  assert.ok(adminHtml.includes("admin.html"));
  const adminOtpHtml = renderAdminLoginScreen({ user: null, supabaseConfigured: true, adminOtpEmail: "admin@example.co.ke" });
  assert.ok(adminOtpHtml.includes("form-admin-verify-otp"));
  assert.ok(adminOtpHtml.includes("admin-resend-otp"));
  const recoverEmailHtml = renderAuthScreen({ authTab: "recover", supabaseConfigured: true, recoverChannel: "email" });
  assert.ok(recoverEmailHtml.includes("Email OTP") && recoverEmailHtml.includes("Phone SMS OTP"));
  const recoverPhoneOtpHtml = renderAuthScreen({ authTab: "recover", supabaseConfigured: true, recoverChannel: "phone", recoverTarget: "+254711223344" });
  assert.ok(recoverPhoneOtpHtml.includes("form-verify-reset-otp"));
  const indexHtml = fs.readFileSync(path.join(pwaRoot, "index.html"), "utf8");
  assert.ok(!indexHtml.includes("Demo Ledger"));
  const manifestText = fs.readFileSync(path.join(pwaRoot, "manifest.json"), "utf8");
  assert.ok(!manifestText.includes("Demo Mode"));
});

test("earnings calculator, M-Pesa SMS parser, and phone helpers work accurately", () => {
  const machines = initialMachines();
  assert.equal(machines.length, 12);
  const b = calculateEarningsBreakdown(200, 300, 12);
  assert.equal(b.capitalKes, 200);
  assert.equal(b.projectedSurplusKes, 100);
  assert.equal(b.illustrativeDailyDistributionKes, 25);
  assert.equal(normalizeKenyanPhone("0712345678"), "+254712345678");
  assert.equal(escapeHtml("<b>x</b>"), "&lt;b&gt;x&lt;/b&gt;");

  const smsParsed = parseMpesaInput(
    "UCK8912XYZ. Confirmed. KES 1,500.50 sent to 0748185616 on 9/12/26 at 2:15 PM. New M-PESA balance is Ksh4,200.00."
  );
  assert.equal(smsParsed.mpesaCode, "UCK8912XYZ");
  assert.equal(smsParsed.extractedAmountKes, 1500.5);

  const codeOnly = parseMpesaInput(" uck8912xyz ");
  assert.equal(codeOnly.mpesaCode, "UCK8912XYZ");
  assert.equal(codeOnly.extractedAmountKes, null);
});

test("repository integrates with Supabase client interface, RLS isolation & disabled M-Pesa gateway", async () => {
  const tables = {
    platform_config: [{ id: 1, payment_gateway_configured: false, min_withdrawal_kes: 250, max_platform_daily_withdrawal_kes: 350000, withdrawal_day_one: "Tuesday", withdrawal_day_two: "Friday", marketing_budget_kes: 500000, marketing_budget_spent_kes: 0, referral_bonus_kes: 150, verified_business_revenue_kes: 0, operating_expenses_kes: 0 }],
    machines: initialMachines().map((m) => ({
      id: m.id, code: m.code, name: m.name, category: m.category,
      purchase_price_kes: m.purchasePriceKes, duration_days: m.durationDays,
      estimated_total_payout_kes: m.estimatedTotalPayoutKes,
      projected_daily_distribution_kes: m.projectedDailyDistributionKes,
      description: m.description, revenue_source_summary: m.revenueSourceSummary,
      contract_terms: m.contractTerms, available_units: m.availableUnits,
      total_sold_units: 0, visual_type: m.visualType, tier_image_key: m.tierImageKey, is_active: true
    })),
    profiles: [],
    wallets: [],
    user_machines: [],
    transactions: [],
    deposits: [],
    withdrawals: [],
    referrals: [],
    notifications: [],
    support_tickets: [],
    announcements: [],
    audit_logs: []
  };

  let activeSessionUser = null;
  function makeQuery(table) {
    let rows = [...tables[table]];
    const filters = [];
    const apply = () => {
      let out = [...rows];
      for (const f of filters) out = out.filter(f);
      return out;
    };
    const q = {
      select: () => q,
      eq: (col, val) => { filters.push((r) => r[col] === val); return q; },
      order: () => q,
      limit: (n) => { rows = rows.slice(0, n); return q; },
      maybeSingle: async () => ({ data: apply()[0] || null, error: null }),
      insert: async (payload) => {
        const items = Array.isArray(payload) ? payload : [payload];
        for (const item of items) {
          tables[table].push({ id: `${table}_${tables[table].length + 1}`, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), status: "OPEN", admin_reply: "", ...item });
        }
        return { data: items, error: null };
      },
      update: (patch) => ({
        eq: async (col, val) => {
          for (const r of tables[table]) if (r[col] === val) Object.assign(r, patch);
          return { data: null, error: null };
        }
      }),
      then: (resolve) => resolve({ data: apply(), error: null })
    };
    return q;
  }

  const mockSupabase = {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      getSession: async () => ({ data: { session: activeSessionUser ? { user: activeSessionUser } : null }, error: null }),
      signUp: async ({ email, options }) => {
        const id = `usr_${tables.profiles.length + 1}`;
        activeSessionUser = { id, email };
        tables.profiles.push({
          id, member_id: "MX-KE-26-0001", full_name: options.data.full_name,
          phone_number: options.data.phone_number, email, role: "member",
          verification_status: "UNVERIFIED", kyc_document_ref: "", mpesa_number: options.data.phone_number,
          referral_code: "MX-TEST01", is_suspended: false, created_at: new Date().toISOString()
        });
        tables.wallets.push({
          user_id: id, available_balance_kes: 0, pending_balance_kes: 0,
          verified_deposits_kes: 0, total_distributions_kes: 0, total_withdrawals_kes: 0,
          total_invested_kes: 0, referral_bonus_earned_kes: 0
        });
        return { data: { user: activeSessionUser, session: { user: activeSessionUser } }, error: null };
      },
      signInWithPassword: async ({ email }) => {
        const prof = tables.profiles.find((p) => p.email === email);
        if (!prof) return { data: null, error: { message: "Invalid credentials" } };
        activeSessionUser = { id: prof.id, email: prof.email };
        return { data: { user: activeSessionUser, session: { user: activeSessionUser } }, error: null };
      },
      signOut: async () => { activeSessionUser = null; return { error: null }; },
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
      signInWithOtp: async () => ({ data: {}, error: null }),
      verifyOtp: async ({ email, phone, token }) => {
        if (token !== "123456") return { data: null, error: { message: "Invalid OTP" } };
        const prof = tables.profiles.find((p) => (email ? p.email === email : p.phone_number === phone));
        if (!prof) return { data: null, error: { message: "User not found" } };
        activeSessionUser = { id: prof.id, email: prof.email };
        return { data: { user: activeSessionUser, session: { user: activeSessionUser } }, error: null };
      },
      updateUser: async () => ({ data: {}, error: null })
    },
    from: (tbl) => makeQuery(tbl),
    rpc: async (name, args) => {
      if (name === "submit_manual_deposit") {
        const dup = tables.deposits.find((d) => d.mpesa_receipt_number === args.p_mpesa_code);
        if (dup) {
          return { data: null, error: { message: `Duplicate M-Pesa transaction code ${args.p_mpesa_code} has already been submitted.` } };
        }
        const depId = `dep_${tables.deposits.length + 1}`;
        tables.deposits.push({
          id: depId,
          user_id: activeSessionUser.id,
          mpesa_phone: args.p_phone,
          amount_kes: args.p_amount,
          checkout_request_id: `MPESA-${args.p_mpesa_code}`,
          mpesa_receipt_number: args.p_mpesa_code,
          mpesa_sms_message: args.p_sms_message || "",
          status: "PENDING_CONFIRMATION",
          failure_reason: "",
          admin_note: "",
          created_at: new Date().toISOString()
        });
        return { data: depId, error: null };
      }
      if (name === "admin_approve_deposit") {
        if (!args.p_verified) {
          return { data: null, error: { message: "Transaction verification confirmation is required before approving a deposit." } };
        }
        const dep = tables.deposits.find((d) => d.id === args.p_deposit_id);
        if (dep.status !== "PENDING_CONFIRMATION") {
          return { data: null, error: { message: "Deposit already finalized." } };
        }
        const w = tables.wallets.find((row) => row.user_id === dep.user_id);
        const credit = args.p_credit_amount ?? dep.amount_kes;
        w.available_balance_kes += credit;
        w.verified_deposits_kes += credit;
        dep.status = "VERIFIED_CREDITED";
        dep.admin_note = args.p_note || "";
        dep.verified_at = new Date().toISOString();
        dep.verified_by = activeSessionUser.id;
        dep.verified_by_name = "Amina Hassan";
        tables.transactions.push({
          id: `tx_${tables.transactions.length + 1}`,
          user_id: dep.user_id,
          deposit_id: dep.id,
          type: "DEPOSIT",
          amount_kes: credit,
          balance_after_kes: w.available_balance_kes,
          status: "VERIFIED",
          reference_code: dep.mpesa_receipt_number,
          description: `Admin verified M-Pesa deposit (${dep.mpesa_receipt_number})`,
          immutable_hash: "abc123def4567890",
          created_at: new Date().toISOString()
        });
        tables.audit_logs.push({
          id: `aud_${tables.audit_logs.length + 1}`,
          actor_id: activeSessionUser.id,
          actor_role: "super_admin",
          actor_name: "Amina Hassan",
          actor_email: "amina@example.co.ke",
          action: "DEPOSIT_APPROVED",
          target_entity: dep.id,
          details: `Approved deposit ${dep.mpesa_receipt_number} for KSh ${credit}`,
          checksum: "sha256_dep_approved",
          created_at: new Date().toISOString()
        });
        return { data: w.available_balance_kes, error: null };
      }
      if (name === "admin_reject_deposit") {
        const dep = tables.deposits.find((d) => d.id === args.p_deposit_id);
        dep.status = "REJECTED";
        dep.failure_reason = args.p_reason;
        dep.verified_at = new Date().toISOString();
        dep.verified_by = activeSessionUser.id;
        dep.verified_by_name = "Amina Hassan";
        tables.audit_logs.push({
          id: `aud_${tables.audit_logs.length + 1}`,
          actor_id: activeSessionUser.id,
          actor_role: "super_admin",
          actor_name: "Amina Hassan",
          actor_email: "amina@example.co.ke",
          action: "DEPOSIT_REJECTED",
          target_entity: dep.id,
          details: `Rejected deposit: ${args.p_reason}`,
          checksum: "sha256_dep_rejected",
          created_at: new Date().toISOString()
        });
        return { data: null, error: null };
      }
      if (name === "admin_mark_deposit_failed") {
        const dep = tables.deposits.find((d) => d.id === args.p_deposit_id);
        dep.status = "FAILED";
        dep.failure_reason = args.p_reason;
        dep.verified_at = new Date().toISOString();
        dep.verified_by = activeSessionUser.id;
        dep.verified_by_name = "Amina Hassan";
        tables.audit_logs.push({
          id: `aud_${tables.audit_logs.length + 1}`,
          actor_id: activeSessionUser.id,
          actor_role: "super_admin",
          actor_name: "Amina Hassan",
          actor_email: "amina@example.co.ke",
          action: "DEPOSIT_FAILED",
          target_entity: dep.id,
          details: `Marked failed: ${args.p_reason}`,
          checksum: "sha256_dep_failed",
          created_at: new Date().toISOString()
        });
        return { data: null, error: null };
      }
      if (name === "admin_update_user_balance") {
        const w = tables.wallets.find((row) => row.user_id === args.p_target_user_id);
        w.available_balance_kes = args.p_new_available_balance;
        return { data: w.available_balance_kes, error: null };
      }
      if (name === "admin_list_members") {
        const merged = tables.profiles.map((p) => {
          const w = tables.wallets.find((row) => row.user_id === p.id) || {};
          return { ...w, ...p };
        });
        return { data: merged, error: null };
      }
      if (name === "admin_review_kyc") {
        const prof = tables.profiles.find((row) => row.id === args.p_target_user_id);
        if (!prof) return { data: null, error: { message: "Member profile not found." } };
        const dec = String(args.p_decision || "").toUpperCase();
        if (dec === "VERIFIED") {
          const effRef = String(prof.kyc_document_ref || "").trim() || "ADMIN-VERIFIED";
          prof.verification_status = "VERIFIED";
          prof.kyc_document_ref = effRef;
          prof.kyc_rejection_reason = "";
          prof.kyc_reviewed_at = new Date().toISOString();
          prof.kyc_reviewed_by_name = "Amina Hassan";
          tables.audit_logs.push({
            id: `aud_${tables.audit_logs.length + 1}`,
            actor_id: activeSessionUser.id,
            actor_role: "super_admin",
            actor_name: "Amina Hassan",
            actor_email: "amina@example.co.ke",
            action: "KYC_APPROVED",
            target_entity: prof.id,
            details: `Approved KYC (${effRef})`,
            checksum: "sha256_kyc_ok",
            created_at: new Date().toISOString()
          });
          return { data: "VERIFIED", error: null };
        }
        prof.verification_status = "REJECTED";
        prof.kyc_rejection_reason = args.p_reason;
        prof.kyc_reviewed_at = new Date().toISOString();
        prof.kyc_reviewed_by_name = "Amina Hassan";
        tables.audit_logs.push({
          id: `aud_${tables.audit_logs.length + 1}`,
          actor_id: activeSessionUser.id,
          actor_role: "super_admin",
          actor_name: "Amina Hassan",
          actor_email: "amina@example.co.ke",
          action: "KYC_REJECTED",
          target_entity: prof.id,
          details: `Rejected KYC: ${args.p_reason}`,
          checksum: "sha256_kyc_reject",
          created_at: new Date().toISOString()
        });
        return { data: "REJECTED", error: null };
      }
      if (name === "admin_update_member_profile") {
        const prof = tables.profiles.find((row) => row.id === args.p_target_user_id);
        if (!prof) return { data: null, error: { message: "Target member profile not found." } };
        prof.full_name = args.p_full_name;
        prof.phone_number = args.p_phone_number || null;
        prof.mpesa_number = args.p_mpesa_number || "";
        prof.verification_status = args.p_verification_status;
        prof.kyc_document_ref = args.p_kyc_document_ref || "";
        prof.is_suspended = Boolean(args.p_is_suspended);
        prof.suspension_reason = args.p_suspension_reason || "";
        if (args.p_role) prof.role = args.p_role;
        tables.audit_logs.push({
          id: `aud_${tables.audit_logs.length + 1}`,
          actor_id: activeSessionUser.id,
          actor_role: "super_admin",
          actor_name: "Amina Hassan",
          actor_email: "amina@example.co.ke",
          action: "MEMBER_PROFILE_UPDATED",
          target_entity: prof.id,
          details: `Updated member ${prof.full_name} (${prof.member_id})`,
          checksum: "sha256_profile_updated",
          created_at: new Date().toISOString()
        });
        return { data: prof.id, error: null };
      }
      if (name === "request_withdrawal") {
        const wdId = `wd_${tables.withdrawals.length + 1}`;
        tables.withdrawals.push({
          id: wdId,
          user_id: activeSessionUser.id,
          mpesa_phone: args.p_phone,
          amount_kes: args.p_amount,
          status: "PENDING_APPROVAL",
          idempotency_key: args.p_idempotency_key,
          scheduled_window: "Tuesday & Friday Payout Window",
          requested_at: new Date().toISOString()
        });
        return { data: wdId, error: null };
      }
      return { data: null, error: null };
    }
  };

  repository.setClientForTesting(mockSupabase, true);
  await repository.init();

  const reg = await repository.registerUser({
    fullName: "Amina Hassan",
    phone: "0711223344",
    email: "amina@example.co.ke",
    password: "StrongPassword!1"
  });
  assert.equal(reg.needsEmailConfirmation, false);
  const user = repository.getCurrentUser();
  assert.equal(user.availableBalanceKes, 0);
  assert.equal(user.role, "member");
  assert.equal(repository.getCurrentAdmin(), null);

  // Member submits manual M-Pesa deposit after sending to 0748185616
  const code = await repository.submitManualDeposit({
    amountKes: 500,
    phone: "0711223344",
    mpesaCode: "uck8912xyz"
  });
  assert.equal(code, "UCK8912XYZ");
  assert.equal(repository.state.deposits[0].status, "PENDING_CONFIRMATION");
  // Duplicate M-Pesa code submission must be blocked
  await assert.rejects(
    () => repository.submitManualDeposit({ amountKes: 500, phone: "0711223344", mpesaCode: "UCK8912XYZ" }),
    /Duplicate M-Pesa/
  );
  // Second deposit to test Failed status lifecycle
  await repository.submitManualDeposit({ amountKes: 300, phone: "0711223344", mpesaCode: "FAIL9988AA" });
  // Wallet remains KSh 0 until Admin approves
  assert.equal(repository.getCurrentUser().availableBalanceKes, 0);

  await repository.requestWithdrawal(500, "0711223344", "IDEMP_1");
  assert.equal(repository.state.withdrawals[0].status, "PENDING_APPROVAL");

  await repository.logoutMember();
  assert.equal(repository.getCurrentUser(), null);

  // Email & Phone OTP password reset flows
  const resetEmailTarget = await repository.sendPasswordResetOtpByEmail("amina@example.co.ke");
  assert.equal(resetEmailTarget, "amina@example.co.ke");
  const resetViaEmailUser = await repository.verifyResetOtpAndChangePassword({
    channel: "email",
    target: resetEmailTarget,
    token: "123456",
    newPassword: "NewStrongPassword!2"
  });
  assert.equal(resetViaEmailUser.email, "amina@example.co.ke");

  await repository.logoutMember();
  const resetPhoneTarget = await repository.sendPasswordResetOtpByPhone("0711223344");
  assert.equal(resetPhoneTarget, "+254711223344");
  const resetViaPhoneUser = await repository.verifyResetOtpAndChangePassword({
    channel: "phone",
    target: resetPhoneTarget,
    token: "123456",
    newPassword: "NewStrongPassword!3"
  });
  assert.equal(resetViaPhoneUser.phoneNumber, "+254711223344");

  await repository.logoutMember();

  // Passwordless Admin OTP sign-in preserves RBAC enforcement
  await repository.sendAdminOtp("amina@example.co.ke");
  await assert.rejects(() => repository.verifyAdminOtp("amina@example.co.ke", "123456"), /Access denied/);

  tables.profiles[0].role = "super_admin";
  const admin = await repository.verifyAdminOtp("amina@example.co.ke", "123456");
  assert.equal(admin.role, "super_admin");

  // Approval requires explicit transaction verification confirmation & emits immediate live event
  const liveEvents = [];
  const unsubLive = repository.onLiveUpdate((ev) => liveEvents.push(ev));

  const pendingDep = repository.state.deposits.find((d) => d.mpesaReceiptNumber === "UCK8912XYZ");
  await assert.rejects(
    () => repository.approveDeposit(pendingDep.id, { creditAmountKes: 500, note: "No check", verified: false }),
    /verification confirmation is required/i
  );

  // Admin approves manual M-Pesa deposit & credits wallet exactly once
  const approvedBal = await repository.approveDeposit(pendingDep.id, {
    creditAmountKes: 500,
    note: "Verified M-Pesa SMS",
    verified: true
  });
  assert.equal(approvedBal, 500);
  assert.equal(repository.getCurrentUser().availableBalanceKes, 500);
  assert.ok(liveEvents.some((ev) => ev.type === "DEPOSIT_APPROVED" && ev.newBalanceKes === 500));
  unsubLive();

  // Member can paste a full M-Pesa confirmation SMS message (code + amount auto-extracted)
  const smsCode = await repository.submitManualDeposit({
    amountKes: "",
    phone: "0711223344",
    mpesaCode: "SMS9911ZZZ Confirmed. Ksh750.00 sent to 0748185616 on 9/12/26 at 3:10 PM."
  });
  assert.equal(smsCode, "SMS9911ZZZ");
  const smsDep = repository.state.deposits.find((d) => d.mpesaReceiptNumber === "SMS9911ZZZ");
  assert.equal(smsDep.amountKes, 750);
  assert.ok(smsDep.mpesaSmsMessage.includes("Confirmed. Ksh750.00"));

  // Attempting second approval on already-credited deposit must fail
  await assert.rejects(
    () => repository.approveDeposit(pendingDep.id, { creditAmountKes: 500, verified: true }),
    /already been approved/i
  );

  // Admin marks second deposit as Failed with audit log
  const failedDep = repository.state.deposits.find((d) => d.mpesaReceiptNumber === "FAIL9988AA");
  await repository.markDepositFailed(failedDep.id, "Unmatched M-Pesa transaction code");
  assert.equal(repository.state.deposits.find((d) => d.id === failedDep.id).status, "FAILED");

  const manualBal = await repository.adminUpdateUserBalance({
    targetUserId: admin.id,
    newBalanceKes: 1250,
    reason: "Manual M-Pesa adjustment"
  });
  assert.equal(manualBal, 1250);
  assert.equal(repository.getCurrentUser().availableBalanceKes, 1250);

  // Member Approval & KYC Management: Admin can approve brand-new unverified members directly without waiting for KYC upload
  const unverifiedMembersHtml = renderAdminDashboardScreen({ state: repository.state, admin, metrics: repository.getAdminMetrics(), adminTab: "members" });
  assert.ok(unverifiedMembersHtml.includes("Approve Member"));
  assert.ok(!unverifiedMembersHtml.includes('data-action="admin-approve-kyc" data-id="usr_1" disabled'));

  await repository.adminReviewKyc(admin.id, "VERIFIED");
  assert.equal(repository.getCurrentUser().verificationStatus, "VERIFIED");
  assert.equal(repository.getCurrentUser().kycDocumentRef, "ADMIN-VERIFIED");

  await repository.submitVerification(admin.id, "34567890");
  assert.equal(repository.getCurrentUser().verificationStatus, "UNVERIFIED");

  await repository.adminReviewKyc(admin.id, "REJECTED", "Document ref unreadable");
  assert.equal(repository.getCurrentUser().verificationStatus, "REJECTED");
  assert.equal(repository.getCurrentUser().kycRejectionReason, "Document ref unreadable");

  const rejectedKycScreen = renderVerificationScreen({ user: repository.getCurrentUser() });
  assert.ok(rejectedKycScreen.includes("Document ref unreadable"));
  assert.ok(rejectedKycScreen.includes("Resubmit Identity Reference"));

  await repository.submitVerification(admin.id, "98765432");
  await repository.adminReviewKyc(admin.id, "VERIFIED");
  assert.equal(repository.getCurrentUser().verificationStatus, "VERIFIED");

  // Admin full edit access to member details with audit logging
  await repository.adminUpdateMemberProfile({
    targetUserId: admin.id,
    fullName: "Amina Hassan Updated",
    phoneNumber: "0711223344",
    mpesaNumber: "0711223344",
    verificationStatus: "VERIFIED",
    kycDocumentRef: "KE-DOC-98765432",
    isSuspended: false,
    suspensionReason: "",
    role: "super_admin"
  });
  assert.equal(repository.getCurrentUser().fullName, "Amina Hassan Updated");
  assert.ok(repository.state.auditLogs.some((a) => a.action === "MEMBER_PROFILE_UPDATED"));

  const metrics = repository.getAdminMetrics();
  assert.equal(metrics.totalRegisteredUsers, 1);
  assert.equal(metrics.activeMembersCount, 1);
  assert.equal(metrics.totalDepositsCount, 3);
  assert.equal(metrics.approvedDepositsCount, 1);
  assert.equal(metrics.failedDepositsCount, 1);
  assert.equal(metrics.pendingDepositsCount, 1);
  assert.equal(metrics.totalWithdrawalsCount, 1);
  assert.equal(metrics.pendingWithdrawalsCount, 1);
  assert.equal(metrics.activeCatalogPackagesCount, 12);

  const depositHtml = renderDepositScreen({ state: repository.state, user: admin });
  assert.ok(depositHtml.includes("0748185616"));
  assert.ok(depositHtml.includes("form-manual-deposit"));
  assert.ok(depositHtml.includes("<textarea"));
  assert.ok(depositHtml.includes("Pending Payment"));
  assert.ok(depositHtml.includes("PENDING"));
  assert.ok(!/daraja/i.test(depositHtml));

  const homeWithPendingHtml = renderHomeScreen({ state: repository.state, user: admin, canInstall: false, isStandalone: true });
  assert.ok(homeWithPendingHtml.includes("M-Pesa Payment Pending"));
  assert.ok(homeWithPendingHtml.includes("SMS9911ZZZ"));

  const overviewHtml = renderAdminDashboardScreen({ state: repository.state, admin, metrics, adminTab: "overview" });
  assert.ok(overviewHtml.includes("Total Registered Members"));
  assert.ok(overviewHtml.includes("Direct Admin Access Link"));
  assert.ok(overviewHtml.includes("copy-admin-link"));
  assert.ok(overviewHtml.includes("Pending M-Pesa Deposits"));
  assert.ok(overviewHtml.includes("SMS9911ZZZ"));
  assert.ok(overviewHtml.includes("New Members &amp; Pending Approvals"));
  assert.ok(overviewHtml.includes("Active Members"));
  assert.ok(overviewHtml.includes("Active Machine Packages"));
  assert.ok(!overviewHtml.includes("PENDING_REVIEW"));

  const membersHtml = renderAdminDashboardScreen({ state: repository.state, admin, metrics, adminTab: "members", userSearch: "+254711" });
  assert.ok(membersHtml.includes("Amina Hassan"));
  assert.ok(membersHtml.includes("MX-KE-26-0001"));
  assert.ok(membersHtml.includes("Open Profile &amp; Details"));
  assert.ok(!membersHtml.includes("PENDING_REVIEW"));

  const kycHtml = renderAdminDashboardScreen({ state: repository.state, admin, metrics, adminTab: "kyc" });
  assert.ok(kycHtml.includes("KYC Compliance"));
  assert.ok(kycHtml.includes("KE-DOC-98765432"));
  assert.ok(!kycHtml.includes("PENDING_REVIEW"));

  const memberDetailHtml = renderAdminDashboardScreen({ state: repository.state, admin, metrics, adminTab: "members", selectedMemberId: admin.id });
  assert.ok(memberDetailHtml.includes("Back to Members Directory"));
  assert.ok(memberDetailHtml.includes("Edit Member Details"));
  assert.ok(memberDetailHtml.includes("Purchased Machine Packages"));
  assert.ok(memberDetailHtml.includes("Member Deposit History"));
  assert.ok(memberDetailHtml.includes("Member Withdrawal History"));
  assert.ok(memberDetailHtml.includes("Complete Transaction History"));

  const treasuryHtml = renderAdminDashboardScreen({ state: repository.state, admin, metrics, adminTab: "treasury" });
  assert.ok(treasuryHtml.includes("0748185616"));
  assert.ok(treasuryHtml.includes("form-admin-update-balance"));
  assert.ok(treasuryHtml.includes("UCK8912XYZ"));
  assert.ok(treasuryHtml.includes("Confirmed. Ksh750.00"));
  assert.ok(treasuryHtml.includes("FAIL9988AA"));
  assert.ok(!/daraja/i.test(treasuryHtml));

  const txSearchHtml = renderAdminDashboardScreen({ state: repository.state, admin, metrics, adminTab: "transactions", txSearch: "UCK8912XYZ" });
  assert.ok(txSearchHtml.includes("UCK8912XYZ"));
  assert.ok(txSearchHtml.includes("amina@example.co.ke"));

  const auditsHtml = renderAdminDashboardScreen({ state: repository.state, admin, metrics, adminTab: "audits" });
  assert.ok(auditsHtml.includes("DEPOSIT_APPROVED"));
  assert.ok(auditsHtml.includes("DEPOSIT_FAILED"));
  assert.ok(auditsHtml.includes("KYC_APPROVED"));
  assert.ok(auditsHtml.includes("KYC_REJECTED"));

  const marketHtml = renderMarketplaceScreen({ state: repository.state });
  for (let i = 1; i <= 12; i++) {
    assert.ok(marketHtml.includes(`mch-${String(i).padStart(2, "0")}.jpg`), `Missing unique machine image mch-${String(i).padStart(2, "0")}.jpg`);
  }
  assert.ok(marketHtml.includes("machine-amount-strip"));
  assert.ok(marketHtml.includes("SOLAR NODE"));
  assert.ok(marketHtml.includes("DATA VAULT"));

  for (const html of [
    renderHomeScreen({ state: repository.state, user: admin, canInstall: false, isStandalone: true }),
    marketHtml,
    renderMachineDetailScreen({ state: repository.state, machineId: "MCH_01" }),
    renderPurchaseConfirmScreen({ state: repository.state, user: admin, machineId: "MCH_01" }),
    renderCalculatorScreen({ state: repository.state, calcPrice: "200", calcPayout: "300", calcDays: "12" }),
    renderMyMachinesScreen({ state: repository.state, user: admin, tab: "active" }),
    renderWalletScreen({ state: repository.state, user: admin }),
    depositHtml,
    renderWithdrawScreen({ state: repository.state, user: admin, idempotencyKey: "IDEMP_X" }),
    renderProfileScreen({ state: repository.state, user: admin, isStandalone: false, canInstall: true }),
    renderReferralsScreen({ state: repository.state, user: admin }),
    renderNotificationsScreen({ state: repository.state, user: admin }),
    renderSupportScreen({ state: repository.state, user: admin }),
    renderVerificationScreen({ user: admin }),
    renderSecurityScreen({ user: admin }),
    renderTransactionsScreen({ state: repository.state, user: admin }),
    renderLegalScreen(),
    overviewHtml,
    membersHtml,
    memberDetailHtml,
    treasuryHtml,
    txSearchHtml,
    auditsHtml
  ]) {
    assert.ok(typeof html === "string" && html.length > 100);
  }
});

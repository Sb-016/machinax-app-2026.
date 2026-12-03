import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pwaRoot = path.resolve(__dirname, "..");

import {
  calculateEarningsBreakdown,
  escapeHtml,
  normalizeKenyanPhone
} from "../js/security.js";
import { initialMachines } from "../js/seed.js";
import { repository } from "../js/repository.js";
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
  assert.equal(manifest.short_name, "MACHINAX");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.theme_color, "#060A08");
  assert.equal(manifest.background_color, "#060A08");
  assert.ok(manifest.icons.length >= 8);
  for (const icon of manifest.icons) {
    const iconPath = path.join(pwaRoot, icon.src.replace(/^\.\//, ""));
    assert.ok(fs.existsSync(iconPath), `Missing manifest icon: ${icon.src}`);
  }
  const has192 = manifest.icons.some((i) => i.sizes === "192x192");
  const has512 = manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "any");
  const hasMaskable = manifest.icons.some((i) => i.purpose === "maskable");
  assert.ok(has192 && has512 && hasMaskable, "Requires 192, 512, and maskable icons");
});

test("sw.js CORE_ASSETS entries all exist on disk", () => {
  const swText = fs.readFileSync(path.join(pwaRoot, "sw.js"), "utf8");
  const match = swText.match(/const CORE_ASSETS = \[([\s\S]*?)\];/);
  assert.ok(match, "CORE_ASSETS array must exist in sw.js");
  const entries = [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(entries.length >= 20);
  for (const rel of entries) {
    if (rel === "./") continue;
    const full = path.join(pwaRoot, rel.replace(/^\.\//, ""));
    assert.ok(fs.existsSync(full), `Missing precache asset in sw.js: ${rel}`);
  }
});

test("index.html wires manifest, styles, icons, and module app entry", () => {
  const html = fs.readFileSync(path.join(pwaRoot, "index.html"), "utf8");
  assert.match(html, /rel="manifest"\s+href="\.\/manifest\.json"/);
  assert.match(html, /rel="stylesheet"\s+href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/js\/app\.js"/);
  assert.match(html, /content="#060A08"/);
});

test("12 machine packages span KSh 200 to KSh 100,000 across 6 tiers", () => {
  const machines = initialMachines();
  assert.equal(machines.length, 12);
  assert.equal(machines[0].purchasePriceKes, 200);
  assert.equal(machines[0].durationDays, 12);
  assert.equal(machines[11].purchasePriceKes, 100000);
  assert.equal(machines[11].durationDays, 30);
});

test("earnings calculator separates capital from projected surplus", () => {
  const b = calculateEarningsBreakdown(200, 300, 12);
  assert.equal(b.capitalKes, 200);
  assert.equal(b.projectedSurplusKes, 100);
  assert.equal(b.illustrativeDailyDistributionKes, 25);
});

test("Kenyan phone normalization and HTML escaping work reliably", () => {
  assert.equal(normalizeKenyanPhone("0712345678"), "+254712345678");
  assert.equal(normalizeKenyanPhone("+254722111222"), "+254722111222");
  assert.equal(normalizeKenyanPhone("12345"), null);
  assert.equal(escapeHtml('<script>alert("x")</script>'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
});

test("end-to-end member, Daraja deposit, machine purchase, withdrawal & admin flow", async () => {
  const state = await repository.init();
  const demo = await repository.loginDemoMember();
  assert.equal(demo.memberId, "MX-KE-26-4819");

  // Register new user with Wanjiku's referral code
  const newUser = await repository.registerUser({
    fullName: "Amina Hassan",
    phone: "0711223344",
    email: "amina@machinax.co.ke",
    password: "StrongPassword!1",
    referralCode: demo.referralCode
  });
  assert.equal(newUser.phoneNumber, "+254711223344");
  assert.equal(newUser.referredByCode, demo.referralCode);

  // Daraja deposit cannot credit before callback
  const dep = await repository.initiateMpesaDeposit(newUser.id, 1000, "0711223344");
  await assert.rejects(() => repository.verifyDepositServerSide(dep.id), /before verified Daraja callback/);
  await repository.simulateDarajaCallback(dep.id);
  await repository.verifyDepositServerSide(dep.id, "TEST_ADMIN");
  assert.equal(newUser.availableBalanceKes, 1000);

  // Purchase Starter Machine (KSh 200)
  const contract = await repository.purchaseMachine(newUser.id, "MCH_01");
  assert.equal(contract.purchasePriceKes, 200);
  assert.equal(newUser.availableBalanceKes, 800);

  // Verify account & test withdrawal rules
  await assert.rejects(() => repository.requestWithdrawal(newUser.id, 300, "0711223344", "IDEMP_1"), /Complete account verification/);
  await repository.submitVerification(newUser.id, "ID998877", true);
  await assert.rejects(() => repository.requestWithdrawal(newUser.id, 100, "0711223344", "IDEMP_2"), /Minimum withdrawal/);
  const wd = await repository.requestWithdrawal(newUser.id, 300, "0711223344", "IDEMP_3");
  assert.equal(wd.status, "PENDING_APPROVAL");
  assert.equal(newUser.availableBalanceKes, 500);
  assert.equal(newUser.pendingBalanceKes, 300);

  // Admin first-run claim & payout approval
  const admin = await repository.claimFirstAdminAccount("Grace Mutua", "grace@machinax.co.ke", "AdminPass#2026");
  assert.equal(admin.role, "SUPER_ADMIN");
  await repository.approveWithdrawal(admin, wd.id);
  await repository.markWithdrawalPaid(admin, wd.id, "B2C-TEST-991");
  assert.equal(wd.status, "PAID");
  assert.equal(newUser.pendingBalanceKes, 0);
  await assert.rejects(() => repository.markWithdrawalPaid(admin, wd.id, "B2C-DUP"), /Double payment prevented/);

  // Verified distribution cycle
  const distMsg = await repository.runVerifiedDistributionCycle(admin);
  assert.match(distMsg, /Distributed KSh/);

  // Smoke-check all HTML screen renderers
  const metrics = repository.getAdminMetrics();
  const screens = [
    renderAuthScreen({ authTab: "login", canInstall: true }),
    renderHomeScreen({ state, user: newUser, canInstall: true, isStandalone: false }),
    renderMarketplaceScreen({ state }),
    renderMachineDetailScreen({ state, machineId: "MCH_01" }),
    renderPurchaseConfirmScreen({ state, user: newUser, machineId: "MCH_01" }),
    renderCalculatorScreen({ state, calcPrice: "200", calcPayout: "300", calcDays: "12" }),
    renderMyMachinesScreen({ state, user: newUser, tab: "active" }),
    renderWalletScreen({ state, user: newUser }),
    renderDepositScreen({ state, user: newUser }),
    renderWithdrawScreen({ state, user: newUser, idempotencyKey: "IDEMP_99" }),
    renderProfileScreen({ state, user: newUser, isStandalone: false, canInstall: true }),
    renderReferralsScreen({ state, user: newUser }),
    renderNotificationsScreen({ state, user: newUser }),
    renderSupportScreen({ state, user: newUser }),
    renderVerificationScreen({ user: newUser, demoOtp: "123456", otpSent: true, otpVerified: false }),
    renderSecurityScreen({ user: newUser }),
    renderTransactionsScreen({ state, user: newUser }),
    renderLegalScreen(),
    renderAdminLoginScreen({ adminCount: 1 }),
    renderAdminDashboardScreen({ state, admin, metrics, adminTab: "overview" }),
    renderAdminDashboardScreen({ state, admin, metrics, adminTab: "treasury" }),
    renderAdminDashboardScreen({ state, admin, metrics, adminTab: "machines" }),
    renderAdminDashboardScreen({ state, admin, metrics, adminTab: "users" })
  ];
  for (const html of screens) {
    assert.ok(typeof html === "string" && html.length > 100);
  }
});

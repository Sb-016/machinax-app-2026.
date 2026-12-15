import { MACHINE_CATEGORIES } from "./seed.js";
import {
  calculateEarningsBreakdown,
  escapeHtml,
  formatDateOnly,
  formatKes,
  formatKesCompact
} from "./security.js";
import {
  capitalBarHtml,
  kvRowHtml,
  machineArtHtml,
  machineThemeFor,
  pillHtml,
  supabaseConfigNoticeHtml,
  transactionCardHtml
} from "./illustrations.js";

export function renderAuthScreen({
  authTab = "login",
  canInstall = false,
  supabaseConfigured = false,
  emailNotice = "",
  recoveryMode = false,
  recoverChannel = "email",
  recoverTarget = ""
}) {
  return `
    <div class="hero-backdrop"></div>
    <div class="auth-container">
      <div class="row-between">
        <div class="row">
          <img src="./icons/icon-96.png" alt="MACHINAX logo" style="width:44px;height:44px;border-radius:12px;border:1px solid rgba(0,255,127,0.5);" />
          <div>
            <div class="display-title">MACHINAX</div>
            <div class="text-xs text-neon">Kenya Machine Revenue Platform • PWA</div>
          </div>
        </div>
        <button class="btn btn-ghost btn-sm" data-action="nav" data-route="admin">Admin</button>
      </div>

      ${supabaseConfigNoticeHtml(supabaseConfigured)}

      ${emailNotice ? `
        <div class="card highlighted text-sm">
          <div class="fw-bold text-neon">Check Your Email</div>
          <div class="text-xs text-sage" style="margin-top:4px;">${escapeHtml(emailNotice)}</div>
        </div>` : ""}

      ${canInstall ? `
        <div class="install-banner">
          <div>
            <div class="fw-bold text-sm">Install MACHINAX App</div>
            <div class="text-xs text-sage">Add to your Android home screen for fullscreen access.</div>
          </div>
          <button class="btn btn-primary btn-sm" data-action="install-pwa">Install</button>
        </div>` : ""}

      ${recoveryMode ? `
        <div class="card highlighted col">
          <div class="fw-bold">Set New Password</div>
          <div class="text-xs text-sage">Enter a strong new password for your MACHINAX account.</div>
          <form id="form-complete-recovery" class="col" style="margin-top:6px;">
            <div class="field">
              <label for="rec-new-pwd">New Password (min 8 characters)</label>
              <input id="rec-new-pwd" name="newPassword" type="password" class="input" required minlength="8" />
            </div>
            <button type="submit" class="btn btn-primary btn-full">Save New Password</button>
          </form>
        </div>
      ` : `
        <div class="card highlighted col">
          <div class="tabs">
            <button class="tab-btn ${authTab === "login" ? "active" : ""}" data-action="auth-tab" data-tab="login">Sign In</button>
            <button class="tab-btn ${authTab === "register" ? "active" : ""}" data-action="auth-tab" data-tab="register">Register</button>
            <button class="tab-btn ${authTab === "recover" ? "active" : ""}" data-action="auth-tab" data-tab="recover">Recover</button>
          </div>

          ${authTab === "login" ? `
            <form id="form-login" class="col" style="margin-top:8px;">
              <div class="fw-bold">Member Sign In</div>
              <div class="field">
                <label for="login-email">Registered Email Address</label>
                <input id="login-email" name="email" type="email" class="input" required placeholder="you@example.co.ke" />
              </div>
              <div class="field">
                <label for="login-pwd">Password</label>
                <input id="login-pwd" name="password" type="password" class="input" required placeholder="Enter your password" />
              </div>
              <button type="submit" class="btn btn-primary btn-full">
                Sign In to MACHINAX
              </button>
            </form>
          ` : ""}

          ${authTab === "register" ? `
            <form id="form-register" class="col" style="margin-top:8px;">
              <div class="fw-bold">Create Member Account</div>
              <div class="text-xs text-sage">Creates an isolated member profile and KSh 0.00 server wallet.</div>
              <div class="field">
                <label for="reg-name">Full Legal Name</label>
                <input id="reg-name" name="fullName" class="input" required minlength="3" placeholder="e.g. Amina Hassan" />
              </div>
              <div class="field">
                <label for="reg-phone">Kenyan Phone (07XX or +2547XX)</label>
                <input id="reg-phone" name="phone" class="input" required placeholder="0712345678" />
              </div>
              <div class="field">
                <label for="reg-email">Email Address</label>
                <input id="reg-email" name="email" type="email" class="input" required placeholder="you@example.co.ke" />
              </div>
              <div class="field">
                <label for="reg-pwd">Password (min 8 characters)</label>
                <input id="reg-pwd" name="password" type="password" class="input" required minlength="8" placeholder="At least 8 characters" />
              </div>
              <div class="field">
                <label for="reg-ref">Referral Code (Optional)</label>
                <input id="reg-ref" name="referralCode" class="input" placeholder="Optional referral code" />
              </div>
              <button type="submit" class="btn btn-primary btn-full">
                Create Member Account
              </button>
            </form>
          ` : ""}

          ${authTab === "recover" ? `
            <div class="col" style="margin-top:8px;">
              <div class="fw-bold">Reset Password via OTP</div>
              <div class="text-xs text-sage">Receive a 6-digit OTP via Email or SMS (Phone SMS requires an SMS provider enabled in Supabase Auth).</div>
              <div class="tabs">
                <button type="button" class="tab-btn ${recoverChannel === "email" ? "active" : ""}" data-action="recover-channel" data-channel="email">Email OTP</button>
                <button type="button" class="tab-btn ${recoverChannel === "phone" ? "active" : ""}" data-action="recover-channel" data-channel="phone">Phone SMS OTP</button>
              </div>

              ${recoverTarget ? `
                <div class="card col" style="background:var(--bg-forest-deep);">
                  <div class="text-xs text-neon fw-bold">OTP Sent to ${escapeHtml(recoverTarget)}</div>
                  <div class="text-xs text-sage">
                    ${recoverChannel === "phone"
                      ? "Enter the 6-digit SMS OTP code sent to your phone and set your new password:"
                      : "Enter the 6-digit recovery OTP from your email (or tap the reset link in your email) and set your new password:"}
                  </div>
                  <form id="form-verify-reset-otp" class="col" style="margin-top:4px;">
                    <input type="hidden" name="channel" value="${escapeHtml(recoverChannel)}" />
                    <input type="hidden" name="target" value="${escapeHtml(recoverTarget)}" />
                    <div class="field">
                      <label for="rec-otp">6-Digit OTP Code</label>
                      <input id="rec-otp" name="token" inputmode="numeric" autocomplete="one-time-code" class="input mono" required minlength="6" maxlength="10" placeholder="123456" />
                    </div>
                    <div class="field">
                      <label for="rec-otp-pwd">New Password (min 8 characters)</label>
                      <input id="rec-otp-pwd" name="newPassword" type="password" class="input" required minlength="8" placeholder="At least 8 characters" />
                    </div>
                    <button type="submit" class="btn btn-primary btn-full">
                      Verify OTP &amp; Reset Password
                    </button>
                  </form>
                  <button type="button" class="btn btn-ghost btn-sm" data-action="recover-reset-target">Resend / Change ${recoverChannel === "phone" ? "Phone" : "Email"}</button>
                </div>
              ` : recoverChannel === "phone" ? `
                <form id="form-recover-phone" class="col">
                  <div class="field">
                    <label for="rec-phone">Registered Kenyan Phone (07XX or +2547XX)</label>
                    <input id="rec-phone" name="phone" class="input" required placeholder="0712345678" />
                  </div>
                  <button type="submit" class="btn btn-primary btn-full">
                    Send Reset OTP to Phone
                  </button>
                </form>
              ` : `
                <form id="form-recover" class="col">
                  <div class="field">
                    <label for="rec-email">Registered Email</label>
                    <input id="rec-email" name="email" type="email" class="input" required placeholder="you@example.co.ke" />
                  </div>
                  <button type="submit" class="btn btn-primary btn-full">
                    Send Reset OTP to Email
                  </button>
                </form>
              `}
            </div>
          ` : ""}
        </div>
      `}

      <div class="text-xs text-sage">
        Revenue-sharing projections are illustrative only and not guaranteed returns. Actual distributions depend strictly on verified business revenue and formal contracts.
      </div>
    </div>
  `;
}

export function renderHomeScreen({ state, user, canInstall, isStandalone }) {
  const cfg = state.platformConfig;
  const userMachines = state.userMachines.filter((m) => m.userId === user.id);
  const activeMachines = userMachines.filter((m) => !m.isCompleted);
  const userTx = state.transactions.filter((t) => t.userId === user.id);
  const dayAgo = Date.now() - 86400000;
  const todaysDistributions = userTx
    .filter((t) => t.type === "REVENUE_DISTRIBUTION" && t.createdAt >= dayAgo)
    .reduce((s, t) => s + t.amountKes, 0);
  const unreadNotifs = state.notifications.filter((n) => n.userId === user.id && !n.isRead).length;
  const activeAnns = state.announcements.filter((a) => a.isActive);
  const isAdmin = user.role === "super_admin" || user.role === "finance_admin" || user.role === "operations_admin";
  const pendingDeposits = state.deposits.filter(
    (d) =>
      d.userId === user.id &&
      (d.status === "PENDING_CONFIRMATION" || d.status === "STK_PUSH_SENT" || d.status === "CALLBACK_RECEIVED" || d.status === "PENDING")
  );

  return `
    <div class="page-container">
      ${isAdmin ? `
        <div class="card highlighted row-between" style="padding:10px 14px;">
          <div>
            <div class="text-xs mono text-neon fw-bold">ADMIN FULL ACCESS ACTIVE</div>
            <div class="text-xs text-sage">Monitoring full app • Session stays signed in</div>
          </div>
          <button class="btn btn-primary btn-sm" data-action="nav" data-route="admin">Admin Portal →</button>
        </div>` : ""}

      <div class="row-between">
        <div>
          <h1 class="display-title">Jambo, ${escapeHtml(user.fullName.split(" ")[0])}</h1>
          <div class="row" style="margin-top:4px;">
            <span class="mono text-xs text-neon">${escapeHtml(user.memberId)}</span>
            ${pillHtml(user.verificationStatus, user.verificationStatus === "VERIFIED" ? "emerald" : user.verificationStatus === "REJECTED" ? "coral" : "amber")}
          </div>
        </div>
        <div class="row">
          ${isAdmin ? `<button class="btn btn-outline btn-sm" data-action="nav" data-route="admin">Admin</button>` : ""}
          <button class="icon-btn" data-action="nav" data-route="notifications" aria-label="Notifications">
            <span>🔔</span>
            ${unreadNotifs > 0 ? `<span class="badge-dot">${unreadNotifs}</span>` : ""}
          </button>
        </div>
      </div>

      ${!isStandalone ? `
        <div class="install-banner">
          <div>
            <div class="fw-bold text-sm">Install MACHINAX on Android Chrome</div>
            <div class="text-xs text-sage">${canInstall ? "Tap Install for fullscreen app icon." : "Open Chrome menu (⋮) → Add to Home screen / Install app."}</div>
          </div>
          ${canInstall
            ? `<button class="btn btn-primary btn-sm" data-action="install-pwa">Install App</button>`
            : `<button class="btn btn-outline btn-sm" data-action="open-install-guide">How to Install</button>`}
        </div>` : ""}

      <div class="hero-card">
        <div class="hero-card-bg">
          <div class="row-between">
            <span class="mono text-xs text-sage">AVAILABLE WALLET BALANCE</span>
            ${pillHtml("LIVE LEDGER", "emerald")}
          </div>
          <div class="display-amount">${escapeHtml(formatKes(user.availableBalanceKes))}</div>
          ${user.pendingBalanceKes > 0
            ? `<div class="text-xs text-amber">Pending Payout Hold: ${escapeHtml(formatKes(user.pendingBalanceKes))}</div>`
            : ""}
          <div class="row" style="margin-top:14px;">
            <button class="btn btn-primary" style="flex:1;" data-action="nav" data-route="machines">Explore Machines</button>
            <button class="btn btn-outline" data-action="nav" data-route="wallet">Wallet</button>
          </div>
        </div>
      </div>

      ${pendingDeposits.length > 0 ? `
        <div class="card highlighted clickable row-between" data-action="nav" data-route="deposit">
          <div style="min-width:0;flex:1;">
            <div class="fw-bold text-amber">M-Pesa Payment Pending (${pendingDeposits.length})</div>
            <div class="text-xs text-sage">
              Code <span class="mono text-neon">${escapeHtml(pendingDeposits[0].mpesaReceiptNumber || "M-PESA")}</span> (${escapeHtml(formatKes(pendingDeposits[0].amountKes))}) stays pending until admin approves.
            </div>
          </div>
          ${pillHtml("PENDING", "amber")}
        </div>` : ""}

      <div class="grid-2">
        <div class="card clickable" data-action="nav" data-route="transactions">
          <div class="row-between text-xs text-sage"><span>Verified Distributions</span><span class="mono">TOTAL</span></div>
          <div class="display-title text-neon" style="margin-top:6px;">${escapeHtml(formatKesCompact(user.totalDistributionsKes))}</div>
        </div>
        <div class="card clickable" data-action="nav" data-route="my-machines">
          <div class="row-between text-xs text-sage"><span>Active Machines</span><span class="mono">UNITS</span></div>
          <div class="display-title" style="margin-top:6px;">${activeMachines.length}</div>
        </div>
        <div class="card clickable" data-action="nav" data-route="my-machines">
          <div class="row-between text-xs text-sage"><span>Today's Distributions</span><span class="mono">24H</span></div>
          <div class="display-title text-neon" style="margin-top:6px;">${escapeHtml(formatKesCompact(todaysDistributions))}</div>
        </div>
        <div class="card clickable" data-action="nav" data-route="calculator">
          <div class="row-between text-xs text-sage"><span>Earnings Calculator</span><span class="mono">TOOL</span></div>
          <div class="display-title text-amber" style="margin-top:6px;">Simulate</div>
        </div>
      </div>

      ${user.verificationStatus === "REJECTED" ? `
        <div class="card highlighted clickable" data-action="nav" data-route="verification">
          <div class="fw-bold text-coral">KYC Document Needs Update</div>
          <div class="text-xs text-sage" style="margin-top:4px;">Tap to submit an updated National ID or Passport reference.</div>
        </div>` : ""}

      ${activeAnns.length > 0 ? `
        <div class="card">
          <div class="fw-bold text-sm text-neon">${escapeHtml(activeAnns[0].title)}</div>
          <div class="text-xs text-sage" style="margin-top:4px;">${escapeHtml(activeAnns[0].body)}</div>
        </div>` : ""}

      <div class="card clickable" data-action="nav" data-route="machines">
        <div class="row-between">
          <div>
            <div class="fw-bold">${state.machines.length} Machine Packages Available</div>
            <div class="text-xs text-sage">KSh 200 Starter to KSh 100,000 Enterprise • 12–30 days</div>
          </div>
          <span class="text-neon fw-bold">Browse →</span>
        </div>
      </div>

      <div class="row-between">
        <div class="fw-bold">Recent Ledger Activity</div>
        <button class="btn btn-ghost btn-sm" data-action="nav" data-route="transactions">View All</button>
      </div>

      <div class="col">
        ${userTx.length === 0
          ? `<div class="card text-sm text-sage">No transactions recorded yet for your account.</div>`
          : userTx.slice(0, 5).map(transactionCardHtml).join("")}
      </div>
    </div>
  `;
}

export function renderMarketplaceScreen({ state, category = "ALL", search = "" }) {
  const q = search.trim().toLowerCase();
  const filtered = state.machines.filter((m) => {
    const catOk = category === "ALL" || m.category === category;
    const searchOk = !q || m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    return catOk && searchOk;
  });

  return `
    <div class="page-container">
      <div class="row-between">
        <div>
          <h1 class="display-title">Machine Marketplace</h1>
          <div class="text-xs text-sage">${state.machines.length} revenue-sharing hardware packages</div>
        </div>
        <button class="btn btn-ghost btn-sm" data-action="nav" data-route="calculator">Calculator</button>
      </div>

      <input id="market-search" class="input" value="${escapeHtml(search)}" placeholder="Search solar, EV, cold-chain, edge vault..." />

      <div class="chips-scroll">
        <button class="chip ${category === "ALL" ? "active" : ""}" data-action="market-cat" data-cat="ALL">All (${state.machines.length})</button>
        ${MACHINE_CATEGORIES.map((c) => `
          <button class="chip ${category === c.id ? "active" : ""}" data-action="market-cat" data-cat="${c.id}">${escapeHtml(c.label)}</button>
        `).join("")}
      </div>

      <div class="grid-auto">
        ${filtered.map((m) => {
          const available = m.isActive && m.availableUnits > 0;
          const theme = machineThemeFor(m);
          return `
            <div class="card clickable machine-card" style="border-color:${theme.accent}55;" data-action="open-machine" data-id="${escapeHtml(m.id)}">
              <div class="machine-card-accent" style="background:linear-gradient(90deg, ${theme.accent}, transparent);"></div>
              <div class="row-between">
                <div class="row" style="gap:6px;flex-wrap:wrap;">
                  <span class="pill" style="background:${theme.badgeBg};border-color:${theme.accent}77;color:${theme.accent};">${escapeHtml(m.category)} • ${escapeHtml(theme.hardwareLabel)}</span>
                </div>
                ${pillHtml(available ? `${m.availableUnits} Units Left` : "Sold Out", available ? "emerald" : "coral")}
              </div>

              <div class="row" style="align-items:center;gap:14px;">
                ${machineArtHtml(m, 126, 126, m.code)}
                <div style="flex:1;min-width:0;">
                  <div class="machine-title-lg">${escapeHtml(m.name)}</div>
                  <div class="text-xs text-sage" style="margin-top:5px;line-height:1.45;">${escapeHtml(m.description)}</div>
                  <div class="text-xs mono" style="margin-top:8px;color:${theme.accent};font-weight:600;">
                    ${m.durationDays}-Day Cycle • Tap for Details →
                  </div>
                </div>
              </div>

              <div class="machine-amount-strip">
                <div class="machine-amount-cell" style="border-top:2px solid ${theme.accent};">
                  <span class="machine-amount-label">Price</span>
                  <span class="machine-amount-value">${escapeHtml(formatKesCompact(m.purchasePriceKes))}</span>
                </div>
                <div class="machine-amount-cell" style="border-top:2px solid #00FF7F;">
                  <span class="machine-amount-label">Est. Daily</span>
                  <span class="machine-amount-value text-neon">+${escapeHtml(formatKesCompact(m.projectedDailyDistributionKes))}</span>
                </div>
                <div class="machine-amount-cell" style="border-top:2px solid #10B981;">
                  <span class="machine-amount-label">Total (${m.durationDays}d)</span>
                  <span class="machine-amount-value" style="color:${theme.accent};">${escapeHtml(formatKesCompact(m.estimatedTotalPayoutKes))}</span>
                </div>
              </div>
            </div>`;
        }).join("")}
      </div>
    </div>
  `;
}

export function renderMachineDetailScreen({ state, machineId }) {
  const m = state.machines.find((item) => item.id === machineId);
  if (!m) {
    return `<div class="page-container"><div class="card">Machine package not found.</div></div>`;
  }
  const b = calculateEarningsBreakdown(m.purchasePriceKes, m.estimatedTotalPayoutKes, m.durationDays);
  const canBuy = m.isActive && m.availableUnits > 0;
  const theme = machineThemeFor(m);

  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">${escapeHtml(m.name)}</div>
          <div class="topbar-sub">${escapeHtml(m.code)} • ${escapeHtml(m.category)} • ${escapeHtml(theme.hardwareLabel)}</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      ${machineArtHtml(m, 300, 240, `${m.code} • ${m.category}`, { fullWidth: true, showHardwareLabel: true })}

      <div class="card highlighted col" style="border-color:${theme.accent}77;">
        <div class="row-between">
          <div>
            <div class="mono text-xs" style="color:${theme.accent};font-weight:700;">PURCHASE PRICE (CAPITAL)</div>
            <div class="display-amount" style="color:#FFFFFF;">${escapeHtml(formatKes(m.purchasePriceKes))}</div>
          </div>
          ${pillHtml(canBuy ? `${m.availableUnits} Units Available` : "Paused / Sold Out", canBuy ? "emerald" : "coral")}
        </div>

        <div class="machine-amount-strip" style="margin-top:4px;">
          <div class="machine-amount-cell" style="border-top:2px solid #00FF7F;">
            <span class="machine-amount-label">Est. Daily</span>
            <span class="machine-amount-value text-neon">+${escapeHtml(formatKesCompact(m.projectedDailyDistributionKes))}</span>
          </div>
          <div class="machine-amount-cell" style="border-top:2px solid ${theme.accent};">
            <span class="machine-amount-label">Est. Total</span>
            <span class="machine-amount-value" style="color:${theme.accent};">${escapeHtml(formatKesCompact(m.estimatedTotalPayoutKes))}</span>
          </div>
          <div class="machine-amount-cell" style="border-top:2px solid #38BDF8;">
            <span class="machine-amount-label">Duration</span>
            <span class="machine-amount-value">${m.durationDays} Days</span>
          </div>
        </div>

        <div class="text-sm" style="margin-top:6px;">${escapeHtml(m.description)}</div>
      </div>

      <div class="card col">
        <div class="fw-bold">Illustrative Financial Assumptions</div>
        ${kvRowHtml("Capital Allocation", formatKes(b.capitalKes))}
        ${kvRowHtml("Projected Surplus (Illustrative)", formatKes(b.projectedSurplusKes), "text-neon")}
        ${kvRowHtml("Estimated Total Payout", formatKes(b.estimatedTotalPayoutKes))}
        ${kvRowHtml("Contract Duration", `${b.earningDays} days`)}
        ${kvRowHtml("Projected Daily Distribution", `${formatKes(b.illustrativeDailyDistributionKes)} / day`, "text-neon")}
        ${capitalBarHtml(b.capitalPortionRatio)}
      </div>

      <div class="card col">
        <div class="fw-bold">Verified Revenue Backing &amp; Contract Terms</div>
        <div class="text-sm">Revenue Source: ${escapeHtml(m.revenueSourceSummary)}</div>
        <div class="text-xs text-sage">${escapeHtml(m.contractTerms)}</div>
        <div class="text-xs text-amber">
          Returns are not guaranteed. Actual daily distributions depend strictly on verified operating revenue minus expenses.
        </div>
      </div>

      <button class="btn btn-outline btn-full" data-action="calc-machine" data-id="${escapeHtml(m.id)}">
        Simulate in Earnings Calculator
      </button>
      <button class="btn btn-primary btn-full" data-action="buy-machine" data-id="${escapeHtml(m.id)}" ${canBuy ? "" : "disabled"}>
        ${canBuy ? `BUY MACHINE (${escapeHtml(formatKesCompact(m.purchasePriceKes))})` : "Currently Unavailable"}
      </button>
    </div>
  `;
}

export function renderPurchaseConfirmScreen({ state, user, machineId }) {
  const m = state.machines.find((item) => item.id === machineId);
  if (!m || !user) return `<div class="page-container"><div class="card">Unable to load purchase context.</div></div>`;
  const hasFunds = user.availableBalanceKes >= m.purchasePriceKes;
  const remaining = user.availableBalanceKes - m.purchasePriceKes;

  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Confirm Machine Purchase</div>
          <div class="topbar-sub">Server-Verified Contract Activation</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="hero-card">
        <div class="hero-card-bg col">
          <div class="mono text-xs text-neon">CONTRACT SUMMARY</div>
          <div class="display-title">${escapeHtml(m.name)}</div>
          <div class="text-xs text-sage">${escapeHtml(m.code)} • ${m.durationDays}-day revenue-share term</div>
          ${kvRowHtml("Member ID", user.memberId)}
          ${kvRowHtml("Purchase Capital", formatKes(m.purchasePriceKes))}
          ${kvRowHtml("Available Wallet Balance", formatKes(user.availableBalanceKes))}
          ${kvRowHtml("Balance After Purchase", hasFunds ? formatKes(remaining) : "Insufficient Funds", hasFunds ? "text-neon" : "text-coral")}
        </div>
      </div>

      ${!hasFunds ? `
        <div class="card col">
          <div class="fw-bold text-coral">Insufficient Verified Wallet Balance</div>
          <div class="text-xs text-sage">
            You need ${escapeHtml(formatKes(m.purchasePriceKes - user.availableBalanceKes))} more in your verified wallet to activate this contract.
          </div>
          <button class="btn btn-outline btn-full" data-action="nav" data-route="wallet">Open Wallet</button>
        </div>` : ""}

      <form id="form-confirm-purchase" data-machine-id="${escapeHtml(m.id)}" class="col">
        <label class="card row" style="cursor:pointer;">
          <input type="checkbox" name="acceptDisclosure" required style="width:20px;height:20px;accent-color:#00FF7F;" />
          <span class="text-xs">
            I understand that projected revenue-sharing distributions are illustrative only, not guaranteed returns, and depend on verified machine operating revenue.
          </span>
        </label>
        <button type="submit" class="btn btn-primary btn-full" ${hasFunds ? "" : "disabled"}>
          Confirm &amp; Activate Machine
        </button>
      </form>
    </div>
  `;
}

export function renderCalculatorScreen({ state, calcPrice, calcPayout, calcDays }) {
  const b = calculateEarningsBreakdown(calcPrice, calcPayout, calcDays);
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Earnings Calculator</div>
          <div class="topbar-sub">Capital vs. Illustrative Projected Surplus</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="text-xs text-sage">Select Machine Preset</div>
      <div class="chips-scroll">
        ${state.machines.map((m) => {
          const theme = machineThemeFor(m);
          const isSel = Number(calcPrice) === m.purchasePriceKes && Number(calcDays) === m.durationDays;
          return `
            <button class="chip ${isSel ? "active" : ""}"
              style="${isSel ? `background:${theme.accent};border-color:${theme.accent};color:#060A08;` : `border-color:${theme.accent}66;`}"
              data-action="calc-preset"
              data-price="${m.purchasePriceKes}"
              data-payout="${m.estimatedTotalPayoutKes}"
              data-days="${m.durationDays}">
              ${escapeHtml(theme.hardwareLabel)} • ${escapeHtml(formatKesCompact(m.purchasePriceKes))}
            </button>`;
        }).join("")}
      </div>

      <div class="card col">
        <div class="field">
          <label for="calc-price">Purchase Capital (KSh)</label>
          <input id="calc-price" type="number" min="0" class="input" value="${escapeHtml(calcPrice)}" />
        </div>
        <div class="field">
          <label for="calc-payout">Total Projected Payout (KSh)</label>
          <input id="calc-payout" type="number" min="0" class="input" value="${escapeHtml(calcPayout)}" />
        </div>
        <div class="field">
          <div class="row-between">
            <label for="calc-days">Earning Duration</label>
            <span id="calc-days-label" class="mono text-neon fw-bold">${escapeHtml(calcDays)} Days</span>
          </div>
          <input id="calc-days" type="range" min="12" max="30" value="${escapeHtml(calcDays)}" style="accent-color:#00FF7F;" />
        </div>
      </div>

      <div class="hero-card">
        <div class="hero-card-bg col" id="calc-result-box">
          <div class="mono text-xs text-sage">ILLUSTRATIVE DAILY DISTRIBUTION</div>
          <div class="display-amount text-neon">${escapeHtml(formatKes(b.illustrativeDailyDistributionKes))} / day</div>
          <div class="text-xs text-sage">
            Formula: ${escapeHtml(formatKesCompact(b.estimatedTotalPayoutKes))} ÷ ${b.earningDays} earning days
          </div>
          <div class="divider"></div>
          ${kvRowHtml("Capital Allocation (Principal)", formatKes(b.capitalKes))}
          ${kvRowHtml("Projected Surplus (Profit Share)", formatKes(b.projectedSurplusKes), "text-neon")}
          ${kvRowHtml("Estimated Total Payout", formatKes(b.estimatedTotalPayoutKes))}
          <div style="margin-top:6px;">${capitalBarHtml(b.capitalPortionRatio)}</div>
        </div>
      </div>

      <div class="card text-xs text-sage">
        Compliance Notice: This calculator shows illustrative assumptions only. It does not guarantee fixed investment returns. Real distributions require verified business revenue and signed contracts.
      </div>
    </div>
  `;
}

export function renderMyMachinesScreen({ state, user, tab = "active" }) {
  const mine = state.userMachines.filter((m) => m.userId === user.id);
  const active = mine.filter((m) => !m.isCompleted);
  const completed = mine.filter((m) => m.isCompleted);
  const shown = tab === "active" ? active : completed;
  const totalInvested = mine.reduce((s, m) => s + m.purchasePriceKes, 0);
  const totalActual = mine.reduce((s, m) => s + m.actualDistributedKes, 0);

  return `
    <div class="page-container">
      <div>
        <h1 class="display-title">My Machines</h1>
        <div class="text-xs text-sage">Active &amp; completed hardware revenue-share contracts</div>
      </div>
      <div class="hero-card">
        <div class="hero-card-bg row-between">
          <div>
            <div class="text-xs text-sage">Total Deployed Capital</div>
            <div class="display-title">${escapeHtml(formatKesCompact(totalInvested))}</div>
          </div>
          <div style="text-align:right;">
            <div class="text-xs text-sage">Actual Verified Distributions</div>
            <div class="display-title text-neon">${escapeHtml(formatKesCompact(totalActual))}</div>
          </div>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${tab === "active" ? "active" : ""}" data-action="mymachines-tab" data-tab="active">Active (${active.length})</button>
        <button class="tab-btn ${tab === "completed" ? "active" : ""}" data-action="mymachines-tab" data-tab="completed">Completed (${completed.length})</button>
      </div>

      <div class="col">
        ${shown.length === 0 ? `
          <div class="card col">
            <div class="fw-bold">${tab === "active" ? "No active machine contracts yet." : "No completed contracts yet."}</div>
            <div class="text-xs text-sage">Explore the MACHINAX Marketplace starting from KSh 200.</div>
            <button class="btn btn-primary btn-full" data-action="nav" data-route="machines">Browse Marketplace</button>
          </div>` : shown.map((c) => {
            const remaining = Math.max(0, c.durationDays - c.daysPaid);
            const pct = c.durationDays > 0 ? Math.min(100, Math.round((c.daysPaid / c.durationDays) * 100)) : 0;
            const tierKey = c.category === "STARTER" || c.category === "STANDARD"
              ? "starter"
              : c.category === "ADVANCED" || c.category === "PREMIUM"
                ? "industrial"
                : "enterprise";
            const theme = machineThemeFor({ visualType: c.visualType, category: c.category, tierImageKey: tierKey });
            return `
              <div class="card highlighted machine-card col" style="border-color:${theme.accent}66;">
                <div class="machine-card-accent" style="background:linear-gradient(90deg, ${theme.accent}, transparent);"></div>
                <div class="row" style="align-items:center;gap:12px;">
                  ${machineArtHtml({ name: c.machineName, visualType: c.visualType, tierImageKey: tierKey }, 104, 104, c.contractReference)}
                  <div style="flex:1;min-width:0;">
                    <div class="row-between">
                      <span class="pill" style="background:${theme.badgeBg};border-color:${theme.accent}66;color:${theme.accent};">${escapeHtml(theme.hardwareLabel)}</span>
                      ${pillHtml(c.isCompleted ? "COMPLETED" : `${remaining}d LEFT`, c.isCompleted ? "emerald" : "neon")}
                    </div>
                    <div class="machine-title-lg" style="margin-top:6px;">${escapeHtml(c.machineName)}</div>
                    <div class="text-xs text-sage" style="margin-top:3px;">
                      Purchased ${escapeHtml(formatDateOnly(c.purchasedAt))} • ${c.durationDays}-day cycle
                    </div>
                  </div>
                </div>
                <div class="machine-amount-strip">
                  <div class="machine-amount-cell" style="border-top:2px solid ${theme.accent};">
                    <span class="machine-amount-label">Capital</span>
                    <span class="machine-amount-value">${escapeHtml(formatKesCompact(c.purchasePriceKes))}</span>
                  </div>
                  <div class="machine-amount-cell" style="border-top:2px solid #00FF7F;">
                    <span class="machine-amount-label">Distributed</span>
                    <span class="machine-amount-value text-neon">${escapeHtml(formatKesCompact(c.actualDistributedKes))}</span>
                  </div>
                  <div class="machine-amount-cell" style="border-top:2px solid #10B981;">
                    <span class="machine-amount-label">Est. Target</span>
                    <span class="machine-amount-value" style="color:${theme.accent};">${escapeHtml(formatKesCompact(c.estimatedTotalPayoutKes))}</span>
                  </div>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${theme.accent};"></div></div>
                <div class="row-between text-xs mono text-sage">
                  <span>Day ${c.daysPaid} of ${c.durationDays}</span>
                  <span>Daily Est: ${escapeHtml(formatKesCompact(c.projectedDailyDistributionKes))}</span>
                </div>
              </div>`;
          }).join("")}
      </div>
    </div>
  `;
}

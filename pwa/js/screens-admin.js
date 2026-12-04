import { ADMIN_ROLES } from "./seed.js";
import {
  escapeHtml,
  formatDateTime,
  formatKes,
  formatKesCompact,
  maskPhone
} from "./security.js";
import {
  kvRowHtml,
  pillHtml,
  supabaseConfigNoticeHtml,
  transactionCardHtml
} from "./illustrations.js";

export function renderAdminLoginScreen({ user, supabaseConfigured, adminOtpEmail = "" }) {
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Admin Governance Portal</div>
          <div class="topbar-sub">Direct Role-Based Access Control (No Admin Password)</div>
        </div>
      </div>
    </div>
    <div class="auth-container">
      ${supabaseConfigNoticeHtml(supabaseConfigured)}

      ${user ? `
        <div class="card highlighted col">
          <div class="row-between">
            <div class="display-title">Admin Role Required</div>
            ${pillHtml(user.role.toUpperCase(), "amber")}
          </div>
          <div class="text-sm text-sage">
            Signed in as <strong>${escapeHtml(user.email)}</strong>. Your account role is currently <span class="mono">${escapeHtml(user.role)}</span>, which does not have Admin Console privileges.
          </div>
          <div class="text-xs text-sage">
            For security, visitors cannot claim admin access in the browser. A database owner must grant <span class="mono">super_admin</span>, <span class="mono">finance_admin</span>, or <span class="mono">operations_admin</span> in Supabase SQL Editor.
          </div>
          <div class="row" style="margin-top:8px;">
            <button class="btn btn-outline" style="flex:1;" data-action="nav" data-route="home">Back to App</button>
            <button class="btn btn-danger" data-action="member-logout">Sign Out</button>
          </div>
        </div>
      ` : `
        <div class="card highlighted col">
          <div class="row-between">
            <div class="display-title">Direct Admin Sign In</div>
            ${pillHtml("PASSWORDLESS", "neon")}
          </div>
          <div class="text-xs text-sage">
            No admin password required. Enter your DB-assigned Admin email to receive a direct sign-in link &amp; 6-digit OTP, or sign in normally on the Member tab for instant Admin Desk access.
          </div>

          ${adminOtpEmail ? `
            <div class="card col" style="background:var(--bg-forest-deep);">
              <div class="text-xs text-neon fw-bold">OTP / Direct Link Sent</div>
              <div class="text-xs text-sage">
                Check <strong>${escapeHtml(adminOtpEmail)}</strong>. Tap the sign-in link in your email or enter the 6-digit OTP below:
              </div>
              <form id="form-admin-verify-otp" class="col" style="margin-top:4px;">
                <input type="hidden" name="email" value="${escapeHtml(adminOtpEmail)}" />
                <div class="field">
                  <label for="adm-otp">6-Digit Email OTP</label>
                  <input id="adm-otp" name="token" inputmode="numeric" autocomplete="one-time-code" class="input mono" required minlength="6" maxlength="10" placeholder="123456" />
                </div>
                <button type="submit" class="btn btn-primary btn-full">
                  Verify OTP &amp; Open Admin Console
                </button>
              </form>
              <button type="button" class="btn btn-ghost btn-sm" data-action="admin-reset-otp">Use Different Admin Email</button>
            </div>
          ` : `
            <form id="form-admin-send-otp" class="col" style="margin-top:6px;">
              <div class="field">
                <label for="adm-email">Registered Admin Email</label>
                <input id="adm-email" name="email" type="email" class="input" required placeholder="admin@example.co.ke" />
              </div>
              <button type="submit" class="btn btn-primary btn-full">
                Send Direct Admin Sign-In Link / OTP
              </button>
            </form>
          `}
        </div>
      `}
    </div>
  `;
}

export function renderAdminDashboardScreen({
  state,
  admin,
  metrics,
  adminTab = "overview",
  userSearch = "",
  txSearch = ""
}) {
  const cfg = state.platformConfig;
  const uq = userSearch.trim().toLowerCase();
  const filteredUsers = state.users.filter((u) =>
    !uq ||
    u.fullName.toLowerCase().includes(uq) ||
    u.memberId.toLowerCase().includes(uq) ||
    u.email.toLowerCase().includes(uq)
  );
  const tq = txSearch.trim().toLowerCase();
  const filteredTxs = state.transactions.filter((t) =>
    !tq ||
    t.referenceCode.toLowerCase().includes(tq) ||
    t.description.toLowerCase().includes(tq) ||
    t.type.toLowerCase().includes(tq)
  );

  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back to Member App">←</button>
        <div>
          <div class="topbar-title">MACHINAX Admin</div>
          <div class="topbar-sub">${escapeHtml(admin.fullName)} • ${escapeHtml(admin.role.toUpperCase())}</div>
        </div>
      </div>
      <button class="btn btn-danger btn-sm" data-action="member-logout">Sign Out</button>
    </div>

    <div class="page-container">
      <div class="tabs">
        <button class="tab-btn ${adminTab === "overview" ? "active" : ""}" data-action="admin-tab" data-tab="overview">Overview</button>
        <button class="tab-btn ${adminTab === "treasury" ? "active" : ""}" data-action="admin-tab" data-tab="treasury">Treasury (${metrics.pendingWithdrawalsCount + metrics.pendingDepositsCount})</button>
        <button class="tab-btn ${adminTab === "machines" ? "active" : ""}" data-action="admin-tab" data-tab="machines">Machines</button>
        <button class="tab-btn ${adminTab === "users" ? "active" : ""}" data-action="admin-tab" data-tab="users">Users &amp; Audits</button>
      </div>

      ${adminTab === "overview" ? `
        <div class="grid-2">
          <div class="card">
            <div class="text-xs text-sage">Registered / Verified Users</div>
            <div class="display-title">${metrics.totalRegisteredUsers} / <span class="text-neon">${metrics.verifiedUsers}</span></div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Buyers / Active Contracts</div>
            <div class="display-title">${metrics.machineBuyers} / <span class="text-neon">${metrics.activeInvestmentsCount}</span></div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Verified Deposits</div>
            <div class="display-title text-emerald">${escapeHtml(formatKesCompact(metrics.totalVerifiedInvestmentPaymentsKes))}</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Machine Sales (${metrics.totalMachineSalesCount})</div>
            <div class="display-title">${escapeHtml(formatKesCompact(metrics.totalMachineSalesVolumeKes))}</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Pending Deposits (${metrics.pendingDepositsCount})</div>
            <div class="display-title text-amber">${escapeHtml(formatKesCompact(metrics.pendingDepositsAmountKes))}</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Completed Payouts</div>
            <div class="display-title text-emerald">${escapeHtml(formatKesCompact(metrics.completedPayoutsKes))}</div>
          </div>
        </div>

        <div class="card highlighted col">
          <div class="fw-bold">Verified Business Revenue &amp; Obligations</div>
          ${kvRowHtml("M-Pesa Daraja Gateway", cfg.paymentGatewayConfigured ? "CONFIGURED" : "NOT CONFIGURED", cfg.paymentGatewayConfigured ? "text-emerald" : "text-amber")}
          ${kvRowHtml("Verified Business Revenue", formatKes(metrics.verifiedBusinessRevenueKes), "text-emerald")}
          ${kvRowHtml("Documented Operating Expenses", formatKes(metrics.operatingExpensesKes))}
          ${kvRowHtml("Net Distributable Revenue", formatKes(metrics.netRevenueKes), "text-neon")}
          ${kvRowHtml("Outstanding Member & Contract Obligations", formatKes(metrics.outstandingObligationsKes), "text-amber")}
          ${kvRowHtml("Withdrawals Pending / Approved", `${metrics.pendingWithdrawalsCount} pending / ${metrics.approvedWithdrawalsCount} approved`)}
          <button class="btn btn-primary btn-full" style="margin-top:6px;" data-action="admin-run-distribution">
            Run Verified Revenue Distribution Cycle
          </button>
        </div>

        <div class="card col">
          <div class="fw-bold">Configurable Financial &amp; Payout Rules</div>
          <form id="form-admin-config" class="col">
            <div class="grid-2">
              <div class="field">
                <label>Min Withdrawal (KSh)</label>
                <input name="minWithdrawalKes" type="number" class="input" required value="${cfg.minWithdrawalKes}" />
              </div>
              <div class="field">
                <label>Daily Platform Cap (KSh)</label>
                <input name="maxPlatformDailyWithdrawalKes" type="number" class="input" required value="${cfg.maxPlatformDailyWithdrawalKes}" />
              </div>
              <div class="field">
                <label>Payout Day 1</label>
                <input name="withdrawalDayOne" class="input" required value="${escapeHtml(cfg.withdrawalDayOne)}" />
              </div>
              <div class="field">
                <label>Payout Day 2</label>
                <input name="withdrawalDayTwo" class="input" required value="${escapeHtml(cfg.withdrawalDayTwo)}" />
              </div>
              <div class="field">
                <label>Verified Revenue (KSh)</label>
                <input name="verifiedBusinessRevenueKes" type="number" class="input" required value="${cfg.verifiedBusinessRevenueKes}" />
              </div>
              <div class="field">
                <label>Operating Expenses (KSh)</label>
                <input name="operatingExpensesKes" type="number" class="input" required value="${cfg.operatingExpensesKes}" />
              </div>
              <div class="field">
                <label>Marketing Budget (KSh)</label>
                <input name="marketingBudgetKes" type="number" class="input" required value="${cfg.marketingBudgetKes}" />
              </div>
              <div class="field">
                <label>Referral Bonus (KSh)</label>
                <input name="referralBonusKes" type="number" class="input" required value="${cfg.referralBonusKes}" />
              </div>
            </div>
            <button type="submit" class="btn btn-outline btn-full">Save Platform Configuration</button>
          </form>
        </div>

        ${admin.role === "super_admin" ? `
          <div class="card col">
            <div class="fw-bold">Assign Role to Registered User (Super Admin)</div>
            <div class="text-xs text-sage">Promotes or demotes an already-registered user securely via PostgreSQL RPC.</div>
            <form id="form-admin-assign-role" class="col">
              <div class="field">
                <label>Select Registered User</label>
                <select name="targetUserId" class="select" required>
                  ${state.users.map((u) => `
                    <option value="${escapeHtml(u.id)}">${escapeHtml(u.fullName)} (${escapeHtml(u.email)}) — ${escapeHtml(u.role)}</option>
                  `).join("")}
                </select>
              </div>
              <div class="field">
                <label>New Role</label>
                <select name="role" class="select">
                  ${ADMIN_ROLES.map((r) => `<option value="${r.id}">${escapeHtml(r.label)}</option>`).join("")}
                </select>
              </div>
              <button type="submit" class="btn btn-ghost btn-full">Update User Role</button>
            </form>
          </div>
        ` : ""}
      ` : ""}

      ${adminTab === "treasury" ? `
        <div class="fw-bold">Withdrawal Requests &amp; B2C Disbursement Queue</div>
        <div class="col">
          ${state.withdrawals.length === 0
            ? `<div class="card text-xs text-sage">No withdrawal requests submitted yet.</div>`
            : state.withdrawals.map((w) => `
              <div class="card col">
                <div class="row-between">
                  <div>
                    <div class="fw-bold">${escapeHtml(w.userName)} • ${escapeHtml(formatKes(w.amountKes))}</div>
                    <div class="text-xs text-sage">${escapeHtml(maskPhone(w.mpesaPhone))} • ${escapeHtml(w.scheduledWindow)}</div>
                    <div class="text-xs mono text-sage">${escapeHtml(w.id)} • ${escapeHtml(formatDateTime(w.requestedAt))}</div>
                    ${w.mpesaB2cReceipt ? `<div class="text-xs mono text-neon">B2C Receipt: ${escapeHtml(w.mpesaB2cReceipt)}</div>` : ""}
                    ${w.rejectionReason ? `<div class="text-xs text-coral">Rejected: ${escapeHtml(w.rejectionReason)}</div>` : ""}
                  </div>
                  ${pillHtml(w.status, w.status === "PAID" ? "emerald" : w.status === "APPROVED" ? "neon" : w.status === "REJECTED" ? "coral" : "amber")}
                </div>
                <div class="row">
                  ${w.status === "PENDING_APPROVAL" ? `
                    <button class="btn btn-primary btn-sm" style="flex:1;" data-action="admin-approve-wd" data-id="${escapeHtml(w.id)}">Approve</button>
                    <button class="btn btn-danger btn-sm" style="flex:1;" data-action="admin-open-reject-wd" data-id="${escapeHtml(w.id)}">Reject</button>
                  ` : ""}
                  ${w.status === "APPROVED" ? `
                    <button class="btn btn-primary btn-sm" style="flex:1;" data-action="admin-open-paid-wd" data-id="${escapeHtml(w.id)}" ${cfg.paymentGatewayConfigured ? "" : "disabled"}>
                      ${cfg.paymentGatewayConfigured ? "Mark Paid (B2C)" : "B2C Disabled"}
                    </button>
                    <button class="btn btn-danger btn-sm" data-action="admin-open-reject-wd" data-id="${escapeHtml(w.id)}">Reject</button>
                  ` : ""}
                </div>
              </div>
            `).join("")}
        </div>

        <div class="fw-bold" style="margin-top:8px;">Server-Verified M-Pesa Deposits</div>
        <div class="col">
          ${state.deposits.length === 0
            ? `<div class="card text-xs text-sage">No M-Pesa deposits recorded yet.</div>`
            : state.deposits.map((d) => `
              <div class="card col">
                <div class="row-between">
                  <div>
                    <div class="fw-bold text-sm">${escapeHtml(d.userName)} • ${escapeHtml(formatKes(d.amountKes))}</div>
                    <div class="text-xs mono text-sage">${escapeHtml(d.checkoutRequestId || d.id)} • ${escapeHtml(maskPhone(d.mpesaPhone))}</div>
                    ${d.mpesaReceiptNumber ? `<div class="text-xs mono text-neon">${escapeHtml(d.mpesaReceiptNumber)}</div>` : ""}
                  </div>
                  ${pillHtml(d.status, d.status === "VERIFIED_CREDITED" ? "emerald" : d.status === "CALLBACK_RECEIVED" ? "neon" : d.status === "FAILED" ? "coral" : "amber")}
                </div>
              </div>
            `).join("")}
        </div>
      ` : ""}

      ${adminTab === "machines" ? `
        <div class="card highlighted col">
          <div class="fw-bold">Publish Platform Announcement</div>
          <form id="form-admin-announcement" class="col">
            <input name="title" class="input" required placeholder="Announcement title" />
            <textarea name="body" rows="2" class="textarea" required placeholder="Announcement message for members..."></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Publish Announcement</button>
          </form>
        </div>

        <div class="fw-bold">Configure ${state.machines.length} Machine Packages</div>
        <div class="grid-auto">
          ${state.machines.map((m) => `
            <form class="card col" data-form="admin-machine" data-id="${escapeHtml(m.id)}">
              <div class="row-between">
                <div>
                  <div class="fw-bold">${escapeHtml(m.name)}</div>
                  <div class="text-xs mono text-neon">${escapeHtml(m.code)} • ${escapeHtml(m.category)} • Sold ${m.totalSoldUnits}</div>
                </div>
                <label class="row text-xs" style="gap:6px;">
                  <input type="checkbox" name="isActive" ${m.isActive ? "checked" : ""} style="accent-color:#00FF7F;" />
                  Active
                </label>
              </div>
              <div class="grid-2">
                <div class="field">
                  <label>Price (KSh)</label>
                  <input name="priceKes" type="number" min="100" class="input" required value="${m.purchasePriceKes}" />
                </div>
                <div class="field">
                  <label>Duration (Days)</label>
                  <input name="durationDays" type="number" min="1" max="60" class="input" required value="${m.durationDays}" />
                </div>
                <div class="field">
                  <label>Est. Total Payout</label>
                  <input name="estimatedPayoutKes" type="number" min="100" class="input" required value="${m.estimatedTotalPayoutKes}" />
                </div>
                <div class="field">
                  <label>Available Units</label>
                  <input name="availableUnits" type="number" min="0" class="input" required value="${m.availableUnits}" />
                </div>
              </div>
              <button type="submit" class="btn btn-outline btn-sm btn-full">Save Package Changes</button>
            </form>
          `).join("")}
        </div>
      ` : ""}

      ${adminTab === "users" ? `
        <div class="fw-bold">Member Directory &amp; Invested Amounts</div>
        <input id="admin-user-search" class="input" value="${escapeHtml(userSearch)}" placeholder="Search member name, ID, or email..." />
        <div class="col">
          ${filteredUsers.map((u) => `
            <div class="card col">
              <div class="row-between">
                <div>
                  <div class="fw-bold">${escapeHtml(u.fullName)}</div>
                  <div class="text-xs mono text-neon">${escapeHtml(u.memberId)} • ${escapeHtml(u.phoneNumber ? maskPhone(u.phoneNumber) : "No phone")}</div>
                  <div class="text-xs text-sage">${escapeHtml(u.email)} • Role: ${escapeHtml(u.role)}</div>
                </div>
                <div class="col" style="align-items:flex-end;gap:4px;">
                  ${pillHtml(u.verificationStatus, u.verificationStatus === "VERIFIED" ? "emerald" : "amber")}
                  ${u.isSuspended ? pillHtml("SUSPENDED", "coral") : ""}
                </div>
              </div>
              ${kvRowHtml("Total Invested", formatKes(u.totalInvestedKes))}
              ${kvRowHtml("Available Wallet", formatKes(u.availableBalanceKes), "text-neon")}
              <div class="row">
                ${u.verificationStatus !== "VERIFIED" ? `
                  <button class="btn btn-outline btn-sm" style="flex:1;" data-action="admin-verify-user" data-id="${escapeHtml(u.id)}">Approve KYC</button>
                ` : ""}
                <button class="btn ${u.isSuspended ? "btn-primary" : "btn-danger"} btn-sm" style="flex:1;"
                  data-action="admin-toggle-suspend"
                  data-id="${escapeHtml(u.id)}"
                  data-suspend="${u.isSuspended ? "0" : "1"}">
                  ${u.isSuspended ? "Reactivate Account" : "Suspend Account"}
                </button>
              </div>
            </div>
          `).join("")}
        </div>

        <div class="fw-bold" style="margin-top:8px;">Support Tickets Queue</div>
        <div class="col">
          ${state.supportTickets.length === 0
            ? `<div class="card text-xs text-sage">No support tickets submitted yet.</div>`
            : state.supportTickets.map((t) => `
              <form class="card col" data-form="admin-reply-ticket" data-id="${escapeHtml(t.id)}">
                <div class="row-between">
                  <div class="fw-bold text-sm">${escapeHtml(t.subject)}</div>
                  ${pillHtml(t.status, t.status === "RESOLVED" ? "emerald" : "amber")}
                </div>
                <div class="text-xs text-sage">${escapeHtml(t.userName)} • ${escapeHtml(t.category)}</div>
                <div class="text-xs">${escapeHtml(t.message)}</div>
                <input name="reply" class="input" value="${escapeHtml(t.adminReply)}" placeholder="Enter official reply..." required />
                <button type="submit" class="btn btn-outline btn-sm">Reply &amp; Resolve</button>
              </form>
            `).join("")}
        </div>

        <div class="fw-bold" style="margin-top:8px;">Searchable Transaction Report</div>
        <input id="admin-tx-search" class="input" value="${escapeHtml(txSearch)}" placeholder="Filter by reference code, type, or description..." />
        <div class="col">
          ${filteredTxs.length === 0
            ? `<div class="card text-xs text-sage">No matching transactions.</div>`
            : filteredTxs.slice(0, 15).map(transactionCardHtml).join("")}
        </div>

        <div class="fw-bold" style="margin-top:8px;">Immutable Audit Logs (${state.auditLogs.length})</div>
        <div class="col">
          ${state.auditLogs.slice(0, 20).map((log) => `
            <div class="card col" style="padding:12px;">
              <div class="row-between">
                <span class="mono text-xs text-neon fw-bold">${escapeHtml(log.action)}</span>
                ${pillHtml(log.actorRole, "neutral")}
              </div>
              <div class="text-xs">${escapeHtml(log.details)}</div>
              <div class="text-xs mono text-sage">${escapeHtml(formatDateTime(log.createdAt))} • SHA256:${escapeHtml(log.checksum.slice(0, 14))}…</div>
            </div>
          `).join("")}
        </div>
      ` : ""}
    </div>
  `;
}

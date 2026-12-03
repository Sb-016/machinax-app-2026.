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
  transactionCardHtml
} from "./illustrations.js";

export function renderAdminLoginScreen({ adminCount }) {
  const isFirstRun = adminCount === 0;
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Admin Governance Portal</div>
          <div class="topbar-sub">Role-Based Access Control • No Hardcoded Passwords</div>
        </div>
      </div>
    </div>
    <div class="auth-container">
      <div class="card highlighted col">
        ${isFirstRun ? `
          <div class="row-between">
            <div class="display-title">First-Run Super Admin Setup</div>
            ${pillHtml("SUPER ADMIN", "neon")}
          </div>
          <div class="text-xs text-sage">
            No administrator credentials are hardcoded in MACHINAX. Claim the first Super Admin seat locally to manage treasury approvals, machine pricing, and audit logs.
          </div>
          <form id="form-admin-claim" class="col" style="margin-top:6px;">
            <div class="field">
              <label for="adm-claim-name">Administrator Name</label>
              <input id="adm-claim-name" name="fullName" class="input" required minlength="3" placeholder="e.g. Grace Mutua" />
            </div>
            <div class="field">
              <label for="adm-claim-email">Admin Email</label>
              <input id="adm-claim-email" name="email" type="email" class="input" required placeholder="admin@machinax.co.ke" />
            </div>
            <div class="field">
              <label for="adm-claim-pwd">Strong Password (min 8 chars)</label>
              <input id="adm-claim-pwd" name="password" type="password" class="input" required minlength="8" />
            </div>
            <button type="submit" class="btn btn-primary btn-full">Claim Super Admin Access</button>
          </form>
        ` : `
          <div class="row-between">
            <div class="display-title">Administrator Sign In</div>
            ${pillHtml("RBAC LOCK", "amber")}
          </div>
          <form id="form-admin-login" class="col" style="margin-top:6px;">
            <div class="field">
              <label for="adm-email">Admin Email</label>
              <input id="adm-email" name="email" type="email" class="input" required />
            </div>
            <div class="field">
              <label for="adm-pwd">Admin Password</label>
              <input id="adm-pwd" name="password" type="password" class="input" required />
            </div>
            <button type="submit" class="btn btn-primary btn-full">Sign In to Admin Console</button>
          </form>
        `}
      </div>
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
          <div class="topbar-sub">${escapeHtml(admin.fullName)} • ${escapeHtml(admin.role)}</div>
        </div>
      </div>
      <button class="btn btn-danger btn-sm" data-action="admin-logout">Lock</button>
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

        ${admin.role === "SUPER_ADMIN" ? `
          <div class="card col">
            <div class="fw-bold">Provision Secondary Admin Role</div>
            <form id="form-admin-create-role" class="col">
              <div class="grid-2">
                <div class="field">
                  <label>Full Name</label>
                  <input name="fullName" class="input" required />
                </div>
                <div class="field">
                  <label>Role</label>
                  <select name="role" class="select">
                    ${ADMIN_ROLES.map((r) => `<option value="${r.id}">${escapeHtml(r.label)}</option>`).join("")}
                  </select>
                </div>
              </div>
              <div class="grid-2">
                <div class="field">
                  <label>Admin Email</label>
                  <input name="email" type="email" class="input" required />
                </div>
                <div class="field">
                  <label>Password (min 8)</label>
                  <input name="password" type="password" class="input" required minlength="8" />
                </div>
              </div>
              <button type="submit" class="btn btn-ghost btn-full">Create Admin Account</button>
            </form>
          </div>
        ` : ""}
      ` : ""}

      ${adminTab === "treasury" ? `
        <div class="fw-bold">Withdrawal Requests &amp; B2C Disbursement Queue</div>
        <div class="col">
          ${state.withdrawals.map((w) => `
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
                  <button class="btn btn-primary btn-sm" style="flex:1;" data-action="admin-open-paid-wd" data-id="${escapeHtml(w.id)}">Mark Paid (B2C)</button>
                  <button class="btn btn-danger btn-sm" data-action="admin-open-reject-wd" data-id="${escapeHtml(w.id)}">Reject</button>
                ` : ""}
              </div>
            </div>
          `).join("")}
        </div>

        <div class="fw-bold" style="margin-top:8px;">M-Pesa Daraja Deposit Reconciliation</div>
        <div class="col">
          ${state.deposits.map((d) => `
            <div class="card col">
              <div class="row-between">
                <div>
                  <div class="fw-bold text-sm">${escapeHtml(d.userName)} • ${escapeHtml(formatKes(d.amountKes))}</div>
                  <div class="text-xs mono text-sage">${escapeHtml(d.checkoutRequestId)} • ${escapeHtml(maskPhone(d.mpesaPhone))}</div>
                  ${d.mpesaReceiptNumber ? `<div class="text-xs mono text-neon">${escapeHtml(d.mpesaReceiptNumber)}</div>` : ""}
                </div>
                ${pillHtml(d.status, d.status === "VERIFIED_CREDITED" ? "emerald" : d.status === "CALLBACK_RECEIVED" ? "neon" : d.status === "FAILED" ? "coral" : "amber")}
              </div>
              <div class="row">
                ${d.status === "STK_PUSH_SENT" ? `
                  <button class="btn btn-outline btn-sm" style="flex:1;" data-action="sim-daraja-callback" data-id="${escapeHtml(d.id)}">Sim Callback</button>
                  <button class="btn btn-danger btn-sm" data-action="fail-daraja-deposit" data-id="${escapeHtml(d.id)}">Fail</button>
                ` : ""}
                ${d.status === "CALLBACK_RECEIVED" ? `
                  <button class="btn btn-primary btn-sm" style="flex:1;" data-action="verify-daraja-deposit" data-id="${escapeHtml(d.id)}">Verify &amp; Credit</button>
                ` : ""}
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

        <div class="fw-bold">Configure 12 Machine Packages</div>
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
                  <div class="text-xs mono text-neon">${escapeHtml(u.memberId)} • ${escapeHtml(maskPhone(u.phoneNumber))}</div>
                  <div class="text-xs text-sage">${escapeHtml(u.email)}</div>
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
          ${state.supportTickets.map((t) => `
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
          ${filteredTxs.slice(0, 15).map(transactionCardHtml).join("")}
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

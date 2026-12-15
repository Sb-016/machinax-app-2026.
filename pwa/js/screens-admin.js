import { ADMIN_ROLES, MPESA_DEPOSIT_PHONE } from "./seed.js";
import {
  escapeHtml,
  formatDateOnly,
  formatDateTime,
  formatKes,
  formatKesCompact,
  maskPhone
} from "./security.js";
import {
  kvRowHtml,
  pillHtml,
  supabaseConfigNoticeHtml
} from "./illustrations.js";

export function getDirectAdminUrl() {
  if (typeof window === "undefined" || !window.location) {
    return "./admin.html";
  }
  const basePath = String(window.location.pathname || "/").replace(/[^/]*$/, "");
  return `${window.location.origin}${basePath}admin.html`;
}

function normalizeDepositBucket(status) {
  const s = String(status || "").toUpperCase();
  if (s === "VERIFIED_CREDITED" || s === "APPROVED") return "APPROVED";
  if (s === "REJECTED") return "REJECTED";
  if (s === "FAILED") return "FAILED";
  return "PENDING";
}

function depositBadgeMeta(status) {
  const bucket = normalizeDepositBucket(status);
  if (bucket === "APPROVED") return { bucket, label: "APPROVED", tone: "emerald" };
  if (bucket === "REJECTED") return { bucket, label: "REJECTED", tone: "coral" };
  if (bucket === "FAILED") return { bucket, label: "FAILED", tone: "coral" };
  return { bucket: "PENDING", label: "PENDING", tone: "amber" };
}

function adminTxTypeLabel(type) {
  const labels = {
    DEPOSIT: "M-Pesa Deposit",
    MACHINE_PURCHASE: "Machine Purchase",
    REVENUE_DISTRIBUTION: "Verified Distribution",
    WITHDRAWAL_REQUEST: "Withdrawal Request",
    WITHDRAWAL_PAID: "Withdrawal Paid",
    WITHDRAWAL_REFUND: "Withdrawal Refund",
    REFERRAL_MARKETING_BONUS: "Marketing Referral Bonus",
    ADMIN_BALANCE_CREDIT: "Admin Balance Credit",
    ADMIN_BALANCE_DEBIT: "Admin Balance Adjustment"
  };
  return labels[type] || type;
}

function adminTxCardHtml(tx) {
  const credits = ["DEPOSIT", "REVENUE_DISTRIBUTION", "REFERRAL_MARKETING_BONUS", "WITHDRAWAL_REFUND", "ADMIN_BALANCE_CREDIT"];
  const isCredit = credits.includes(tx.type);
  const st = String(tx.status || "").toUpperCase();
  const tone = st === "VERIFIED" || st === "COMPLETED" || st === "APPROVED"
    ? "emerald"
    : st === "PENDING"
      ? "amber"
      : "coral";
  return `
    <div class="card col" style="gap:6px;">
      <div class="row-between" style="align-items:flex-start;">
        <div style="min-width:0;flex:1;">
          <div class="fw-bold text-sm">${escapeHtml(adminTxTypeLabel(tx.type))}</div>
          <div class="text-xs text-neon mono">${escapeHtml(tx.userName || "Member")}${tx.memberId ? ` (${escapeHtml(tx.memberId)})` : ""}</div>
          <div class="text-xs text-sage">${escapeHtml(tx.userPhone || "No phone")} • ${escapeHtml(tx.userEmail || "No email")}</div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div class="mono fw-bold ${isCredit ? "text-neon" : ""}">
            ${isCredit ? "+" : "-"}${escapeHtml(formatKesCompact(tx.amountKes))}
          </div>
          <div style="margin-top:4px;">${pillHtml(tx.status, tone)}</div>
        </div>
      </div>
      <div class="text-xs">${escapeHtml(tx.description)}</div>
      <div class="row-between text-xs mono text-sage" style="flex-wrap:wrap;gap:6px;">
        <span>Ref/M-Pesa: <strong class="text-neon">${escapeHtml(tx.referenceCode)}</strong></span>
        <span>Bal After: ${escapeHtml(formatKes(tx.balanceAfterKes))}</span>
      </div>
      <div class="row-between text-xs mono text-sage" style="flex-wrap:wrap;gap:6px;">
        <span>Tx ID: ${escapeHtml(tx.id)}</span>
        <span>${escapeHtml(formatDateTime(tx.createdAt))}</span>
      </div>
      ${tx.userId ? `
        <div class="row" style="margin-top:2px;">
          <button class="btn btn-ghost btn-sm" data-action="admin-open-member" data-id="${escapeHtml(tx.userId)}">Open Member Profile</button>
        </div>
      ` : ""}
    </div>`;
}

function depositCardHtml(d) {
  const { bucket, label, tone } = depositBadgeMeta(d.status);
  const isPending = bucket === "PENDING";
  return `
    <div class="card col">
      <div class="row-between" style="align-items:flex-start;">
        <div style="min-width:0;flex:1;">
          <div class="fw-bold text-sm">${escapeHtml(d.userName)} • ${escapeHtml(formatKes(d.amountKes))}</div>
          <div class="text-xs mono text-neon">M-Pesa Code: ${escapeHtml(d.mpesaReceiptNumber || d.checkoutRequestId || d.id)}</div>
          ${d.mpesaSmsMessage ? `
            <div class="card text-xs" style="background:var(--bg-forest-deep);padding:8px 10px;margin:6px 0;border-color:rgba(0,255,127,0.28);word-break:break-word;">
              <span class="mono text-neon fw-bold">M-Pesa SMS:</span> ${escapeHtml(d.mpesaSmsMessage)}
            </div>
          ` : ""}
          <div class="text-xs text-sage">Member: ${escapeHtml(d.memberId || d.userId)} • ${escapeHtml(d.userEmail || "No email")}</div>
          <div class="text-xs text-sage">Member Phone: ${escapeHtml(d.userPhone || "N/A")} • Sender Phone: ${escapeHtml(d.mpesaPhone)}</div>
          <div class="text-xs text-sage">Submitted: ${escapeHtml(formatDateTime(d.createdAt))}</div>
          ${d.verifiedAt ? `<div class="text-xs text-sage">Reviewed: ${escapeHtml(formatDateTime(d.verifiedAt))}${d.verifiedByName ? ` by ${escapeHtml(d.verifiedByName)}` : ""}</div>` : ""}
          ${d.adminNote ? `<div class="text-xs text-emerald">Admin Note: ${escapeHtml(d.adminNote)}</div>` : ""}
          ${d.failureReason ? `<div class="text-xs text-coral">Reason: ${escapeHtml(d.failureReason)}</div>` : ""}
        </div>
        ${pillHtml(label, tone)}
      </div>
      <div class="row" style="flex-wrap:wrap;">
        <button class="btn btn-ghost btn-sm" data-action="admin-open-member" data-id="${escapeHtml(d.userId)}">Member Profile</button>
        ${isPending ? `
          <button class="btn btn-primary btn-sm" style="flex:1;" data-action="admin-open-approve-dep" data-id="${escapeHtml(d.id)}">Verify &amp; Approve</button>
          <button class="btn btn-danger btn-sm" data-action="admin-open-reject-dep" data-id="${escapeHtml(d.id)}">Reject</button>
          <button class="btn btn-outline btn-sm" data-action="admin-open-fail-dep" data-id="${escapeHtml(d.id)}">Mark Failed</button>
        ` : ""}
      </div>
    </div>`;
}

function renderMemberDetailView({ state, member }) {
  const memberContracts = state.userMachines.filter((c) => c.userId === member.id);
  const memberDeposits = state.deposits.filter((d) => d.userId === member.id);
  const memberWithdrawals = state.withdrawals.filter((w) => w.userId === member.id);
  const memberReferrals = state.referrals.filter((r) => r.referrerUserId === member.id);
  const memberTickets = state.supportTickets.filter((t) => t.userId === member.id);
  const memberTxs = state.transactions.filter((t) => t.userId === member.id);

  return `
    <div class="row-between">
      <button class="btn btn-outline btn-sm" data-action="admin-close-member">← Back to Members Directory</button>
      ${pillHtml(member.isSuspended ? "SUSPENDED" : "ACTIVE", member.isSuspended ? "coral" : "emerald")}
    </div>

    <div class="card highlighted col">
      <div class="row-between" style="align-items:flex-start;">
        <div>
          <div class="display-title">${escapeHtml(member.fullName)}</div>
          <div class="text-xs mono text-neon">${escapeHtml(member.memberId)} • ${escapeHtml(member.role.toUpperCase())}</div>
        </div>
        ${pillHtml(member.verificationStatus, member.verificationStatus === "VERIFIED" ? "emerald" : member.verificationStatus === "REJECTED" ? "coral" : "amber")}
      </div>
      <div class="divider"></div>
      ${kvRowHtml("Email Address", member.email)}
      ${kvRowHtml("Phone Number", member.phoneNumber || "Not provided")}
      ${kvRowHtml("Registered M-Pesa Number", member.mpesaNumber || "Not set")}
      ${kvRowHtml("Registration Date", formatDateTime(member.createdAt))}
      ${kvRowHtml("Account Status", member.isSuspended ? `Suspended (${member.suspensionReason || "Hold"})` : "Active", member.isSuspended ? "text-coral" : "text-emerald")}
      ${kvRowHtml("KYC Verification", member.verificationStatus + (member.kycDocumentRef ? ` (${member.kycDocumentRef})` : ""))}
      ${member.kycRejectionReason ? kvRowHtml("KYC Rejection Reason", member.kycRejectionReason, "text-coral") : ""}
      ${member.kycReviewedAt ? kvRowHtml("KYC Reviewed", `${formatDateTime(member.kycReviewedAt)}${member.kycReviewedByName ? ` by ${member.kycReviewedByName}` : ""}`) : ""}
      ${kvRowHtml("Referral Code", member.referralCode)}
      ${member.referredByCode ? kvRowHtml("Referred By", member.referredByCode) : ""}
      <div class="row" style="flex-wrap:wrap;margin-top:6px;">
        <button class="btn btn-primary btn-sm" style="flex:1;" data-action="admin-open-edit-member" data-id="${escapeHtml(member.id)}">Edit Member Details</button>
        <button class="btn btn-outline btn-sm" style="flex:1;" data-action="admin-open-update-balance" data-id="${escapeHtml(member.id)}">Update Balance</button>
        ${member.verificationStatus !== "VERIFIED" ? `
          <button class="btn btn-primary btn-sm" data-action="admin-approve-kyc" data-id="${escapeHtml(member.id)}">Approve Member</button>
          <button class="btn btn-danger btn-sm" data-action="admin-open-reject-kyc" data-id="${escapeHtml(member.id)}">Reject KYC</button>
        ` : ""}
        <button class="btn ${member.isSuspended ? "btn-primary" : "btn-danger"} btn-sm"
          data-action="admin-toggle-suspend"
          data-id="${escapeHtml(member.id)}"
          data-suspend="${member.isSuspended ? "0" : "1"}">
          ${member.isSuspended ? "Reactivate Account" : "Suspend Account"}
        </button>
      </div>
    </div>

    <div class="card col">
      <div class="fw-bold">Wallet Balance &amp; Totals</div>
      <div class="grid-2">
        <div class="machine-amount-cell">
          <div class="machine-amount-label">Available Wallet</div>
          <div class="machine-amount-value text-neon">${escapeHtml(formatKes(member.availableBalanceKes))}</div>
        </div>
        <div class="machine-amount-cell">
          <div class="machine-amount-label">Pending Hold</div>
          <div class="machine-amount-value text-amber">${escapeHtml(formatKes(member.pendingBalanceKes))}</div>
        </div>
        <div class="machine-amount-cell">
          <div class="machine-amount-label">Verified Deposits</div>
          <div class="machine-amount-value text-emerald">${escapeHtml(formatKes(member.verifiedDepositsKes))}</div>
        </div>
        <div class="machine-amount-cell">
          <div class="machine-amount-label">Total Invested</div>
          <div class="machine-amount-value">${escapeHtml(formatKes(member.totalInvestedKes))}</div>
        </div>
      </div>
      ${kvRowHtml("Total Distributions Received", formatKes(member.totalDistributionsKes), "text-neon")}
      ${kvRowHtml("Total Withdrawals Paid", formatKes(member.totalWithdrawalsKes))}
      ${kvRowHtml("Referral Earnings", formatKes(member.referralBonusEarnedKes), "text-emerald")}
    </div>

    <div class="fw-bold">Purchased Machine Packages (${memberContracts.length})</div>
    <div class="col">
      ${memberContracts.length === 0
        ? `<div class="card text-xs text-sage">No machine packages purchased by this member yet.</div>`
        : memberContracts.map((c) => `
          <div class="card col">
            <div class="row-between">
              <div>
                <div class="fw-bold text-sm">${escapeHtml(c.machineName)}</div>
                <div class="text-xs mono text-neon">${escapeHtml(c.contractReference)} • ${escapeHtml(c.category)}</div>
              </div>
              ${pillHtml(c.isCompleted ? "COMPLETED" : "ACTIVE", c.isCompleted ? "neutral" : "emerald")}
            </div>
            ${kvRowHtml("Package Price", formatKes(c.purchasePriceKes))}
            ${kvRowHtml("Purchase Date", formatDateTime(c.purchasedAt))}
            ${kvRowHtml("Progress", `${c.daysPaid} / ${c.durationDays} days • Distributed ${formatKes(c.actualDistributedKes)}`, "text-neon")}
          </div>
        `).join("")}
    </div>

    <div class="fw-bold">Member Deposit History (${memberDeposits.length})</div>
    <div class="col">
      ${memberDeposits.length === 0
        ? `<div class="card text-xs text-sage">No deposits submitted by this member yet.</div>`
        : memberDeposits.map(depositCardHtml).join("")}
    </div>

    <div class="fw-bold">Member Withdrawal History (${memberWithdrawals.length})</div>
    <div class="col">
      ${memberWithdrawals.length === 0
        ? `<div class="card text-xs text-sage">No withdrawals requested by this member yet.</div>`
        : memberWithdrawals.map((w) => `
          <div class="card col">
            <div class="row-between">
              <div>
                <div class="fw-bold text-sm">${escapeHtml(formatKes(w.amountKes))} • ${escapeHtml(w.mpesaPhone)}</div>
                <div class="text-xs text-sage">${escapeHtml(w.scheduledWindow)} • ${escapeHtml(formatDateTime(w.requestedAt))}</div>
                ${w.mpesaB2cReceipt ? `<div class="text-xs mono text-neon">Receipt: ${escapeHtml(w.mpesaB2cReceipt)}</div>` : ""}
                ${w.rejectionReason ? `<div class="text-xs text-coral">Rejected: ${escapeHtml(w.rejectionReason)}</div>` : ""}
              </div>
              ${pillHtml(w.status, w.status === "PAID" ? "emerald" : w.status === "APPROVED" ? "neon" : w.status === "REJECTED" ? "coral" : "amber")}
            </div>
          </div>
        `).join("")}
    </div>

    <div class="fw-bold">Member Referrals (${memberReferrals.length})</div>
    <div class="col">
      ${memberReferrals.length === 0
        ? `<div class="card text-xs text-sage">No referred members recorded yet.</div>`
        : memberReferrals.map((r) => `
          <div class="card row-between">
            <div>
              <div class="fw-bold text-sm">${escapeHtml(r.referredMemberName)}</div>
              <div class="text-xs mono text-sage">${escapeHtml(r.referredMemberId)} • ${escapeHtml(formatDateTime(r.createdAt))}</div>
            </div>
            <div style="text-align:right;">
              <div class="mono text-neon fw-bold">+${escapeHtml(formatKesCompact(r.bonusAmountKes))}</div>
              ${pillHtml(r.status, "emerald")}
            </div>
          </div>
        `).join("")}
    </div>

    <div class="fw-bold">Member Support Tickets (${memberTickets.length})</div>
    <div class="col">
      ${memberTickets.length === 0
        ? `<div class="card text-xs text-sage">No support tickets from this member.</div>`
        : memberTickets.map((t) => `
          <div class="card col">
            <div class="row-between">
              <div class="fw-bold text-sm">${escapeHtml(t.subject)}</div>
              ${pillHtml(t.status, t.status === "RESOLVED" ? "emerald" : "amber")}
            </div>
            <div class="text-xs text-sage">${escapeHtml(t.category)} • ${escapeHtml(formatDateTime(t.createdAt))}</div>
            <div class="text-xs">${escapeHtml(t.message)}</div>
          </div>
        `).join("")}
    </div>

    <div class="fw-bold">Complete Transaction History (${memberTxs.length})</div>
    <div class="col">
      ${memberTxs.length === 0
        ? `<div class="card text-xs text-sage">No transactions recorded for this member yet.</div>`
        : memberTxs.map(adminTxCardHtml).join("")}
    </div>
  `;
}

export function renderAdminLoginScreen({
  user,
  supabaseConfigured,
  adminOtpEmail = "",
  adminAuthNotice = "",
  adminAuthError = ""
}) {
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

      ${adminAuthError ? `
        <div class="demo-banner">
          <span class="text-coral fw-bold">NOTICE</span>
          <span>${escapeHtml(adminAuthError)}</span>
        </div>
      ` : ""}

      ${adminAuthNotice ? `
        <div class="card highlighted text-xs">
          <div class="fw-bold text-neon">Verification Email Status</div>
          <div class="text-sage" style="margin-top:4px;">${escapeHtml(adminAuthNotice)}</div>
        </div>
      ` : ""}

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
            To access the Admin Portal, sign in with a database-authorized <span class="mono">super_admin</span>, <span class="mono">finance_admin</span>, or <span class="mono">operations_admin</span> account.
          </div>
          <div class="row" style="margin-top:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" style="flex:1;" data-action="admin-switch-account">Switch to Admin Account</button>
            <button class="btn btn-outline" data-action="nav" data-route="home">Back to App</button>
          </div>
        </div>
      ` : `
        <div class="card highlighted col">
          <div class="row-between">
            <div class="display-title">Direct Admin Sign In</div>
            ${pillHtml("PASSWORDLESS", "neon")}
          </div>
          <div class="text-xs text-sage">
            Enter your registered Admin email to receive a sign-in link &amp; 6-digit verification code via email.
          </div>

          ${adminOtpEmail ? `
            <div class="card col" style="background:var(--bg-forest-deep);">
              <div class="text-xs text-neon fw-bold">Verification Code / Link Sent</div>
              <div class="text-xs text-sage">
                Check <strong>${escapeHtml(adminOtpEmail)}</strong> (including Spam/Promotions). Enter the 6-digit verification code below or tap the sign-in link inside your email:
              </div>
              <form id="form-admin-verify-otp" class="col" style="margin-top:4px;">
                <input type="hidden" name="email" value="${escapeHtml(adminOtpEmail)}" />
                <div class="field">
                  <label for="adm-otp">6-Digit Email Verification Code</label>
                  <input id="adm-otp" name="token" inputmode="numeric" autocomplete="one-time-code" class="input mono" required minlength="6" maxlength="12" placeholder="123456" />
                </div>
                <button type="submit" class="btn btn-primary btn-full">
                  Verify Code &amp; Open Admin Console
                </button>
              </form>
              <div class="row" style="flex-wrap:wrap;">
                <button type="button" class="btn btn-outline btn-sm" style="flex:1;" data-action="admin-resend-otp" data-email="${escapeHtml(adminOtpEmail)}">Resend Code / Link</button>
                <button type="button" class="btn btn-ghost btn-sm" data-action="admin-reset-otp">Change Email</button>
              </div>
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

          <div class="divider"></div>
          <div class="col" style="gap:6px;">
            <div class="text-xs text-sage">
              Direct Admin Link (bookmark this URL for 1-tap Admin Portal access):
            </div>
            <div class="row" style="gap:6px;align-items:center;">
              <input class="input mono text-xs" style="flex:1;" readonly value="${escapeHtml(getDirectAdminUrl())}" aria-label="Direct Admin Portal URL" />
              <button type="button" class="btn btn-outline btn-sm" data-action="copy-admin-link">Copy Link</button>
            </div>
            <div class="text-xs text-sage">
              Already registered with a password or email limit reached? Sign in on the Member tab — DB-verified admins are routed straight to the Admin Dashboard.
            </div>
            <button type="button" class="btn btn-outline btn-full btn-sm" data-action="admin-go-member-login">
              Sign In via Member Email &amp; Password →
            </button>
          </div>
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
  userStatusFilter = "ALL",
  selectedMemberId = "",
  kycStatusFilter = "ALL",
  kycSearch = "",
  depositStatusFilter = "ALL",
  depositSearch = "",
  txSearch = "",
  txMemberFilter = "ALL",
  txStatusFilter = "ALL",
  txDateFrom = "",
  txDateTo = "",
  txMinAmount = "",
  txMaxAmount = ""
}) {
  const activeTab = adminTab === "users" ? "members" : adminTab === "deposits" ? "treasury" : adminTab;
  const cfg = state.platformConfig;

  const uq = userSearch.trim().toLowerCase();
  const filteredUsers = state.users.filter((u) => {
    if (userStatusFilter === "ACTIVE" && u.isSuspended) return false;
    if (userStatusFilter === "SUSPENDED" && !u.isSuspended) return false;
    if (userStatusFilter === "VERIFIED" && u.verificationStatus !== "VERIFIED") return false;
    if (userStatusFilter === "UNVERIFIED" && u.verificationStatus !== "UNVERIFIED") return false;
    if (userStatusFilter === "REJECTED" && u.verificationStatus !== "REJECTED") return false;
    if (!uq) return true;
    return (
      String(u.fullName || "").toLowerCase().includes(uq) ||
      String(u.memberId || "").toLowerCase().includes(uq) ||
      String(u.email || "").toLowerCase().includes(uq) ||
      String(u.phoneNumber || "").toLowerCase().includes(uq) ||
      String(u.mpesaNumber || "").toLowerCase().includes(uq)
    );
  });

  const kq = kycSearch.trim().toLowerCase();
  const kycUsers = [...state.users]
    .filter((u) => {
      const hasDoc = String(u.kycDocumentRef || "").trim().length >= 4;
      if (kycStatusFilter === "SUBMITTED" && (!hasDoc || u.verificationStatus === "VERIFIED")) return false;
      if (kycStatusFilter !== "ALL" && kycStatusFilter !== "SUBMITTED" && u.verificationStatus !== kycStatusFilter) return false;
      if (!kq) return true;
      return (
        String(u.fullName || "").toLowerCase().includes(kq) ||
        String(u.memberId || "").toLowerCase().includes(kq) ||
        String(u.email || "").toLowerCase().includes(kq) ||
        String(u.phoneNumber || "").toLowerCase().includes(kq) ||
        String(u.kycDocumentRef || "").toLowerCase().includes(kq)
      );
    })
    .sort((a, b) => {
      const aSub = a.verificationStatus !== "VERIFIED" && String(a.kycDocumentRef || "").trim().length >= 4 ? 0 : a.verificationStatus === "REJECTED" ? 1 : a.verificationStatus === "UNVERIFIED" ? 2 : 3;
      const bSub = b.verificationStatus !== "VERIFIED" && String(b.kycDocumentRef || "").trim().length >= 4 ? 0 : b.verificationStatus === "REJECTED" ? 1 : b.verificationStatus === "UNVERIFIED" ? 2 : 3;
      if (aSub !== bSub) return aSub - bSub;
      return b.createdAt - a.createdAt;
    });

  const selectedMember = selectedMemberId ? state.users.find((u) => u.id === selectedMemberId) : null;

  const dq = depositSearch.trim().toLowerCase();
  const sortedDeposits = [...state.deposits]
    .filter((d) => {
      const bucket = normalizeDepositBucket(d.status);
      if (depositStatusFilter !== "ALL" && bucket !== depositStatusFilter) return false;
      if (!dq) return true;
      return (
        d.userName.toLowerCase().includes(dq) ||
        String(d.userPhone || "").toLowerCase().includes(dq) ||
        String(d.mpesaPhone || "").toLowerCase().includes(dq) ||
        String(d.userEmail || "").toLowerCase().includes(dq) ||
        String(d.memberId || "").toLowerCase().includes(dq) ||
        String(d.mpesaReceiptNumber || "").toLowerCase().includes(dq) ||
        String(d.checkoutRequestId || "").toLowerCase().includes(dq)
      );
    })
    .sort((a, b) => {
      const aPend = normalizeDepositBucket(a.status) === "PENDING";
      const bPend = normalizeDepositBucket(b.status) === "PENDING";
      if (aPend !== bPend) return aPend ? -1 : 1;
      return b.createdAt - a.createdAt;
    });

  const tq = txSearch.trim().toLowerCase();
  const fromTs = txDateFrom ? new Date(`${txDateFrom}T00:00:00`).getTime() : null;
  const toTs = txDateTo ? new Date(`${txDateTo}T23:59:59.999`).getTime() : null;
  const minAmt = txMinAmount !== "" && Number.isFinite(Number(txMinAmount)) ? Number(txMinAmount) : null;
  const maxAmt = txMaxAmount !== "" && Number.isFinite(Number(txMaxAmount)) ? Number(txMaxAmount) : null;

  const filteredTxs = state.transactions.filter((t) => {
    if (txMemberFilter !== "ALL" && t.userId !== txMemberFilter) return false;
    if (txStatusFilter !== "ALL" && String(t.status || "").toUpperCase() !== txStatusFilter) return false;
    if (fromTs !== null && t.createdAt < fromTs) return false;
    if (toTs !== null && t.createdAt > toTs) return false;
    if (minAmt !== null && t.amountKes < minAmt) return false;
    if (maxAmt !== null && t.amountKes > maxAmt) return false;
    if (!tq) return true;
    return (
      String(t.id || "").toLowerCase().includes(tq) ||
      String(t.referenceCode || "").toLowerCase().includes(tq) ||
      String(t.description || "").toLowerCase().includes(tq) ||
      String(t.type || "").toLowerCase().includes(tq) ||
      String(t.userName || "").toLowerCase().includes(tq) ||
      String(t.userPhone || "").toLowerCase().includes(tq) ||
      String(t.userEmail || "").toLowerCase().includes(tq) ||
      String(t.memberId || "").toLowerCase().includes(tq)
    );
  });

  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back to Member App">←</button>
        <div>
          <div class="topbar-title">MACHINAX Admin Portal</div>
          <div class="topbar-sub">${escapeHtml(admin.fullName)} • ${escapeHtml(admin.role.toUpperCase())} • Session Active</div>
        </div>
      </div>
      <div class="row" style="flex-wrap:wrap;gap:6px;">
        <button class="btn btn-ghost btn-sm" data-action="sync-now">Refresh</button>
        <button class="btn btn-outline btn-sm" data-action="nav" data-route="home">Member App</button>
        <button class="btn btn-danger btn-sm" data-action="member-logout">Sign Out</button>
      </div>
    </div>

    <div class="page-container">
      <div class="tabs">
        <button class="tab-btn ${activeTab === "overview" ? "active" : ""}" data-action="admin-tab" data-tab="overview">Summary</button>
        <button class="tab-btn ${activeTab === "members" ? "active" : ""}" data-action="admin-tab" data-tab="members">Members (${metrics.totalRegisteredUsers})</button>
        <button class="tab-btn ${activeTab === "kyc" ? "active" : ""}" data-action="admin-tab" data-tab="kyc">KYC (${metrics.pendingKycCount ?? 0})</button>
        <button class="tab-btn ${activeTab === "treasury" ? "active" : ""}" data-action="admin-tab" data-tab="treasury">Deposits (${metrics.pendingDepositsCount})</button>
        <button class="tab-btn ${activeTab === "transactions" ? "active" : ""}" data-action="admin-tab" data-tab="transactions">Transactions (${state.transactions.length})</button>
        <button class="tab-btn ${activeTab === "machines" ? "active" : ""}" data-action="admin-tab" data-tab="machines">Machines</button>
        <button class="tab-btn ${activeTab === "audits" ? "active" : ""}" data-action="admin-tab" data-tab="audits">Audits (${state.auditLogs.length})</button>
      </div>

      ${state.adminLoadError ? `
        <div class="demo-banner row-between">
          <div>
            <span class="text-amber fw-bold">DB SYNC NOTICE:</span>
            <span>${escapeHtml(state.adminLoadError)}</span>
          </div>
          <button type="button" class="btn btn-outline btn-sm" data-action="sync-now">Retry</button>
        </div>
      ` : ""}

      ${activeTab === "overview" ? `
        <div class="grid-2 admin-kpi-grid">
          <div class="card">
            <div class="text-xs text-sage">Total Registered Members</div>
            <div class="display-title">${metrics.totalRegisteredUsers}</div>
            <div class="text-xs text-sage">KYC Verified: <span class="text-neon">${metrics.verifiedUsers}</span></div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Active Members</div>
            <div class="display-title text-neon">${metrics.activeMembersCount}</div>
            <div class="text-xs text-sage">Suspended: ${metrics.suspendedMembersCount}</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Total Deposits (${metrics.totalDepositsCount})</div>
            <div class="display-title">${escapeHtml(formatKesCompact(metrics.totalDepositsAmountKes))}</div>
            <div class="text-xs text-sage">All submitted requests</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Pending Deposits (${metrics.pendingDepositsCount})</div>
            <div class="display-title text-amber">${escapeHtml(formatKesCompact(metrics.pendingDepositsAmountKes))}</div>
            <div class="text-xs text-sage">Awaiting admin confirmation</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Approved Deposits (${metrics.approvedDepositsCount})</div>
            <div class="display-title text-emerald">${escapeHtml(formatKesCompact(metrics.approvedDepositsAmountKes))}</div>
            <div class="text-xs text-sage">Credited once to wallets</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Rejected / Failed Deposits</div>
            <div class="display-title text-coral">${metrics.rejectedDepositsCount} <span class="text-xs text-sage">/ ${metrics.failedDepositsCount} failed</span></div>
            <div class="text-xs text-sage">${escapeHtml(formatKesCompact(metrics.rejectedDepositsAmountKes + metrics.failedDepositsAmountKes))} uncredited</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Total Withdrawals (${metrics.totalWithdrawalsCount})</div>
            <div class="display-title">${escapeHtml(formatKesCompact(metrics.totalWithdrawalsAmountKes))}</div>
            <div class="text-xs text-emerald">Paid: ${escapeHtml(formatKesCompact(metrics.completedPayoutsKes))}</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Pending Withdrawals (${metrics.pendingWithdrawalsCount})</div>
            <div class="display-title text-amber">${escapeHtml(formatKesCompact(metrics.pendingWithdrawalsAmountKes))}</div>
            <div class="text-xs text-sage">Approved queue: ${metrics.approvedWithdrawalsCount}</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Active Machine Packages</div>
            <div class="display-title text-neon">${metrics.activeInvestmentsCount}</div>
            <div class="text-xs text-sage">${metrics.activeCatalogPackagesCount} catalog tiers active</div>
          </div>
          <div class="card">
            <div class="text-xs text-sage">Machine Sales (${metrics.totalMachineSalesCount})</div>
            <div class="display-title">${escapeHtml(formatKesCompact(metrics.totalMachineSalesVolumeKes))}</div>
            <div class="text-xs text-sage">${metrics.machineBuyers} unique buyers</div>
          </div>
        </div>

        ${(() => {
          const pendingDeposits = sortedDeposits.filter((d) => normalizeDepositBucket(d.status) === "PENDING");
          if (pendingDeposits.length === 0) return "";
          return `
            <div class="card highlighted col">
              <div class="row-between">
                <div>
                  <div class="fw-bold text-amber">Pending M-Pesa Deposits (${pendingDeposits.length})</div>
                  <div class="text-xs text-sage">Submitted codes waiting for admin confirmation before crediting wallets.</div>
                </div>
                <button class="btn btn-outline btn-sm" data-action="admin-tab" data-tab="treasury">All Deposits</button>
              </div>
              <div class="col">
                ${pendingDeposits.slice(0, 5).map(depositCardHtml).join("")}
              </div>
            </div>
          `;
        })()}

        <div class="card col">
          <div class="row-between">
            <div>
              <div class="fw-bold">New Members &amp; Pending Approvals (${state.users.filter((u) => u.verificationStatus !== "VERIFIED").length})</div>
              <div class="text-xs text-sage">Review member profiles or approve new accounts directly.</div>
            </div>
            <button class="btn btn-outline btn-sm" data-action="admin-tab" data-tab="members">All Members (${state.users.length})</button>
          </div>
          ${(() => {
            const recentMembers = [...state.users]
              .sort((a, b) => {
                const aUnver = a.verificationStatus !== "VERIFIED" ? 0 : 1;
                const bUnver = b.verificationStatus !== "VERIFIED" ? 0 : 1;
                if (aUnver !== bUnver) return aUnver - bUnver;
                return b.createdAt - a.createdAt;
              })
              .slice(0, 5);
            if (recentMembers.length === 0) {
              return `<div class="text-xs text-sage">No member profiles loaded yet.</div>`;
            }
            return recentMembers.map((u) => `
              <div class="card col" style="background:var(--bg-forest-deep);padding:12px;">
                <div class="row-between" style="align-items:flex-start;">
                  <div style="min-width:0;flex:1;">
                    <div class="fw-bold text-sm">${escapeHtml(u.fullName)}</div>
                    <div class="text-xs mono text-neon">${escapeHtml(u.memberId)} • ${escapeHtml(u.phoneNumber || u.mpesaNumber || "No phone")}</div>
                    <div class="text-xs text-sage">${escapeHtml(u.email)} • Bal: <strong class="mono text-neon">${escapeHtml(formatKes(u.availableBalanceKes))}</strong></div>
                  </div>
                  ${pillHtml(u.verificationStatus, u.verificationStatus === "VERIFIED" ? "emerald" : u.verificationStatus === "REJECTED" ? "coral" : "amber")}
                </div>
                <div class="row" style="flex-wrap:wrap;">
                  <button class="btn btn-outline btn-sm" data-action="admin-open-member" data-id="${escapeHtml(u.id)}">View Details</button>
                  ${u.verificationStatus !== "VERIFIED" ? `
                    <button class="btn btn-primary btn-sm" data-action="admin-approve-kyc" data-id="${escapeHtml(u.id)}">Approve Member</button>
                  ` : ""}
                </div>
              </div>
            `).join("");
          })()}
        </div>

        <div class="card highlighted col">
          <div class="row-between">
            <div>
              <div class="fw-bold text-neon">Direct Admin Access Link</div>
              <div class="text-xs text-sage">Bookmark or open this direct URL on Android or desktop to jump straight to the Admin Dashboard.</div>
            </div>
            ${pillHtml("ADMIN URL", "neon")}
          </div>
          <input class="input mono text-xs" readonly value="${escapeHtml(getDirectAdminUrl())}" aria-label="Direct Admin Dashboard URL" />
          <div class="row" style="flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-action="copy-admin-link">Copy Direct Admin Link</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="share-admin-link">Share</button>
          </div>
        </div>

        <div class="card highlighted col">
          <div class="fw-bold">Verified Business Revenue &amp; Obligations</div>
          ${kvRowHtml("M-Pesa Deposit Line", `${MPESA_DEPOSIT_PHONE} (Manual Approval)`, "text-neon")}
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

      ${activeTab === "members" ? (
        selectedMember
          ? renderMemberDetailView({ state, member: selectedMember })
          : `
            <div class="row-between">
              <div class="fw-bold">Members Directory (${state.users.length})</div>
              <div class="text-xs text-sage">Showing ${filteredUsers.length} of ${state.users.length}</div>
            </div>
            <input id="admin-user-search" class="input" value="${escapeHtml(userSearch)}" placeholder="Search by name, phone number, email, or member ID..." />
            <div class="chips-scroll">
              ${["ALL", "ACTIVE", "VERIFIED", "UNVERIFIED", "REJECTED", "SUSPENDED"].map((st) => `
                <button class="chip ${userStatusFilter === st ? "active" : ""}" data-action="admin-user-status" data-status="${st}">${st}</button>
              `).join("")}
            </div>
            <div class="col">
              ${filteredUsers.length === 0
                ? `<div class="card text-xs text-sage">No members match your search criteria.</div>`
                : filteredUsers.map((u) => {
                  const unitCount = state.userMachines.filter((c) => c.userId === u.id && !c.isCompleted).length;
                  return `
                  <div class="card col">
                    <div class="row-between" style="align-items:flex-start;">
                      <div style="min-width:0;flex:1;">
                        <div class="fw-bold">${escapeHtml(u.fullName)}</div>
                        <div class="text-xs mono text-neon">${escapeHtml(u.memberId)} • ${escapeHtml(u.phoneNumber || u.mpesaNumber || "No phone")}</div>
                        <div class="text-xs text-sage">${escapeHtml(u.email)}</div>
                        <div class="text-xs text-sage">M-Pesa: ${escapeHtml(u.mpesaNumber || "Not set")} • Registered: ${escapeHtml(formatDateOnly(u.createdAt))} • Role: ${escapeHtml(u.role)}</div>
                        ${u.kycDocumentRef ? `<div class="text-xs mono text-neon">KYC Doc: ${escapeHtml(u.kycDocumentRef)}</div>` : ""}
                      </div>
                      <div class="col" style="align-items:flex-end;gap:4px;">
                        ${pillHtml(u.isSuspended ? "SUSPENDED" : "ACTIVE", u.isSuspended ? "coral" : "emerald")}
                        ${pillHtml(u.verificationStatus, u.verificationStatus === "VERIFIED" ? "emerald" : u.verificationStatus === "REJECTED" ? "coral" : "amber")}
                      </div>
                    </div>
                    ${kvRowHtml("Available Wallet", formatKes(u.availableBalanceKes), "text-neon")}
                    ${kvRowHtml("Verified Deposits / Invested", `${formatKes(u.verifiedDepositsKes)} / ${formatKes(u.totalInvestedKes)} (${unitCount} active)`)}
                    <div class="row" style="flex-wrap:wrap;">
                      <button class="btn btn-primary btn-sm" style="flex:1;" data-action="admin-open-member" data-id="${escapeHtml(u.id)}">Open Profile &amp; Details</button>
                      <button class="btn btn-outline btn-sm" data-action="admin-open-edit-member" data-id="${escapeHtml(u.id)}">Edit Details</button>
                      <button class="btn btn-outline btn-sm" data-action="admin-open-update-balance" data-id="${escapeHtml(u.id)}">Balance</button>
                      ${u.verificationStatus !== "VERIFIED" ? `
                        <button class="btn btn-primary btn-sm" data-action="admin-approve-kyc" data-id="${escapeHtml(u.id)}">Approve Member</button>
                        <button class="btn btn-danger btn-sm" data-action="admin-open-reject-kyc" data-id="${escapeHtml(u.id)}">Reject KYC</button>
                      ` : ""}
                      <button class="btn ${u.isSuspended ? "btn-primary" : "btn-danger"} btn-sm"
                        data-action="admin-toggle-suspend"
                        data-id="${escapeHtml(u.id)}"
                        data-suspend="${u.isSuspended ? "0" : "1"}">
                        ${u.isSuspended ? "Reactivate" : "Suspend"}
                      </button>
                    </div>
                  </div>
                `;
                }).join("")}
            </div>
          `
      ) : ""}

      ${activeTab === "kyc" ? `
        <div class="row-between">
          <div class="fw-bold">KYC Compliance &amp; Verification Review</div>
          <div class="text-xs text-sage">${kycUsers.length} shown</div>
        </div>
        <div class="grid-2">
          <div class="card" style="padding:10px 12px;">
            <div class="text-xs text-sage">Submitted / Verified</div>
            <div class="fw-bold"><span class="text-neon">${metrics.pendingKycCount ?? 0}</span> / <span class="text-emerald">${metrics.verifiedUsers}</span></div>
          </div>
          <div class="card" style="padding:10px 12px;">
            <div class="text-xs text-sage">Rejected / Unverified</div>
            <div class="fw-bold"><span class="text-coral">${metrics.rejectedKycCount ?? 0}</span> / <span class="text-amber">${metrics.unverifiedKycCount ?? 0}</span></div>
          </div>
        </div>
        <input id="admin-kyc-search" class="input" value="${escapeHtml(kycSearch)}" placeholder="Search by member name, ID, phone, email, or KYC document ref..." />
        <div class="chips-scroll">
          ${["ALL", "SUBMITTED", "VERIFIED", "REJECTED", "UNVERIFIED"].map((st) => `
            <button class="chip ${kycStatusFilter === st ? "active" : ""}" data-action="admin-kyc-status" data-status="${st}">${st}</button>
          `).join("")}
        </div>
        <div class="col">
          ${kycUsers.length === 0
            ? `<div class="card text-xs text-sage">No member verification records match this filter.</div>`
            : kycUsers.map((u) => {
              const hasDoc = String(u.kycDocumentRef || "").trim().length >= 4;
              const needsReview = hasDoc && u.verificationStatus !== "VERIFIED";
              return `
                <div class="card ${needsReview ? "highlighted" : ""} col">
                  <div class="row-between" style="align-items:flex-start;">
                    <div style="min-width:0;flex:1;">
                      <div class="fw-bold text-sm">${escapeHtml(u.fullName)}</div>
                      <div class="text-xs mono text-neon">${escapeHtml(u.memberId)} • ${escapeHtml(u.phoneNumber || "No phone")}</div>
                      <div class="text-xs text-sage">${escapeHtml(u.email)} • Joined ${escapeHtml(formatDateOnly(u.createdAt))}</div>
                      <div class="text-xs mono" style="margin-top:4px;">
                        Document Ref: <strong class="${hasDoc ? "text-neon" : "text-amber"}">${escapeHtml(u.kycDocumentRef || "Not submitted")}</strong>
                      </div>
                      ${u.kycReviewedAt ? `<div class="text-xs text-sage">Reviewed: ${escapeHtml(formatDateTime(u.kycReviewedAt))}${u.kycReviewedByName ? ` by ${escapeHtml(u.kycReviewedByName)}` : ""}</div>` : ""}
                      ${u.kycRejectionReason ? `<div class="text-xs text-coral">Rejection Reason: ${escapeHtml(u.kycRejectionReason)}</div>` : ""}
                    </div>
                    ${pillHtml(u.verificationStatus, u.verificationStatus === "VERIFIED" ? "emerald" : u.verificationStatus === "REJECTED" ? "coral" : "amber")}
                  </div>
                  <div class="row" style="flex-wrap:wrap;">
                    <button class="btn btn-ghost btn-sm" data-action="admin-open-member" data-id="${escapeHtml(u.id)}">View Details</button>
                    <button class="btn btn-outline btn-sm" data-action="admin-open-edit-member" data-id="${escapeHtml(u.id)}">Edit</button>
                    ${u.verificationStatus !== "VERIFIED" ? `
                      <button class="btn btn-primary btn-sm" style="flex:1;" data-action="admin-approve-kyc" data-id="${escapeHtml(u.id)}">Approve Member</button>
                      <button class="btn btn-danger btn-sm" data-action="admin-open-reject-kyc" data-id="${escapeHtml(u.id)}">Reject KYC</button>
                    ` : ""}
                  </div>
                </div>
              `;
            }).join("")}
        </div>
      ` : ""}

      ${activeTab === "treasury" ? `
        <div class="row-between">
          <div class="fw-bold">Deposit Monitoring (M-Pesa ${MPESA_DEPOSIT_PHONE})</div>
          <div class="text-xs text-sage">${sortedDeposits.length} shown</div>
        </div>
        <div class="grid-2">
          <div class="card" style="padding:10px 12px;">
            <div class="text-xs text-sage">Pending / Approved</div>
            <div class="fw-bold"><span class="text-amber">${metrics.pendingDepositsCount}</span> / <span class="text-emerald">${metrics.approvedDepositsCount}</span></div>
          </div>
          <div class="card" style="padding:10px 12px;">
            <div class="text-xs text-sage">Rejected / Failed</div>
            <div class="fw-bold text-coral">${metrics.rejectedDepositsCount} / ${metrics.failedDepositsCount}</div>
          </div>
        </div>
        <input id="admin-deposit-search" class="input" value="${escapeHtml(depositSearch)}" placeholder="Search M-Pesa code, member name, phone, or email..." />
        <div class="chips-scroll">
          ${["ALL", "PENDING", "APPROVED", "REJECTED", "FAILED"].map((st) => `
            <button class="chip ${depositStatusFilter === st ? "active" : ""}" data-action="admin-dep-status" data-status="${st}">${st}</button>
          `).join("")}
        </div>
        <div class="col">
          ${sortedDeposits.length === 0
            ? `<div class="card text-xs text-sage">No deposit requests match the selected filter.</div>`
            : sortedDeposits.map(depositCardHtml).join("")}
        </div>

        <div class="card highlighted col" style="margin-top:8px;">
          <div class="fw-bold">Manual Account Balance Update</div>
          <div class="text-xs text-sage">Manually set or update a member's available wallet balance after confirming their M-Pesa transfer.</div>
          <form id="form-admin-update-balance" class="col">
            <div class="field">
              <label for="admin-bal-user">Select Member</label>
              <select id="admin-bal-user" name="targetUserId" class="select" required>
                ${state.users.map((u) => `
                  <option value="${escapeHtml(u.id)}">${escapeHtml(u.fullName)} (${escapeHtml(u.memberId)}) — Current: ${escapeHtml(formatKes(u.availableBalanceKes))}</option>
                `).join("")}
              </select>
            </div>
            <div class="field">
              <label for="admin-bal-amount">New Available Balance (KSh)</label>
              <input id="admin-bal-amount" name="newBalanceKes" type="number" min="0" step="0.01" class="input" required placeholder="e.g. 1500" />
            </div>
            <div class="field">
              <label for="admin-bal-reason">Reason / M-Pesa Reference</label>
              <input id="admin-bal-reason" name="reason" class="input" required minlength="4" placeholder="e.g. Verified M-Pesa deposit UCK8912XYZ" />
            </div>
            <button type="submit" class="btn btn-primary btn-full">Update Account Balance</button>
          </form>
        </div>

        <div class="fw-bold" style="margin-top:8px;">Withdrawal Requests &amp; Manual M-Pesa Payout Queue</div>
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
                    ${w.mpesaB2cReceipt ? `<div class="text-xs mono text-neon">M-Pesa Receipt: ${escapeHtml(w.mpesaB2cReceipt)}</div>` : ""}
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
                    <button class="btn btn-primary btn-sm" style="flex:1;" data-action="admin-open-paid-wd" data-id="${escapeHtml(w.id)}">
                      Mark Paid (M-Pesa)
                    </button>
                    <button class="btn btn-danger btn-sm" data-action="admin-open-reject-wd" data-id="${escapeHtml(w.id)}">Reject</button>
                  ` : ""}
                </div>
              </div>
            `).join("")}
        </div>
      ` : ""}

      ${activeTab === "transactions" ? `
        <div class="row-between">
          <div class="fw-bold">Transaction Search &amp; Ledger</div>
          <div class="text-xs text-sage">${filteredTxs.length} matching</div>
        </div>
        <div class="card col">
          <div class="field">
            <label for="admin-tx-search">Search Member Name, Phone, Email, M-Pesa Code, or Transaction ID</label>
            <input id="admin-tx-search" class="input" value="${escapeHtml(txSearch)}" placeholder="e.g. UCK8912XYZ, Amina, 0711..., TX ID..." />
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="admin-tx-member">Member Filter</label>
              <select id="admin-tx-member" class="select">
                <option value="ALL" ${txMemberFilter === "ALL" ? "selected" : ""}>All Registered Members</option>
                ${state.users.map((u) => `
                  <option value="${escapeHtml(u.id)}" ${txMemberFilter === u.id ? "selected" : ""}>${escapeHtml(u.fullName)} (${escapeHtml(u.memberId)})</option>
                `).join("")}
              </select>
            </div>
            <div class="field">
              <label for="admin-tx-status">Transaction Status</label>
              <select id="admin-tx-status" class="select">
                ${["ALL", "COMPLETED", "VERIFIED", "PENDING", "REJECTED", "FAILED"].map((st) => `
                  <option value="${st}" ${txStatusFilter === st ? "selected" : ""}>${st === "ALL" ? "All Statuses" : st}</option>
                `).join("")}
              </select>
            </div>
            <div class="field">
              <label for="admin-tx-date-from">From Date</label>
              <input id="admin-tx-date-from" type="date" class="input" value="${escapeHtml(txDateFrom)}" />
            </div>
            <div class="field">
              <label for="admin-tx-date-to">To Date</label>
              <input id="admin-tx-date-to" type="date" class="input" value="${escapeHtml(txDateTo)}" />
            </div>
            <div class="field">
              <label for="admin-tx-min-amount">Min Amount (KSh)</label>
              <input id="admin-tx-min-amount" type="number" min="0" step="1" class="input" value="${escapeHtml(txMinAmount)}" placeholder="0" />
            </div>
            <div class="field">
              <label for="admin-tx-max-amount">Max Amount (KSh)</label>
              <input id="admin-tx-max-amount" type="number" min="0" step="1" class="input" value="${escapeHtml(txMaxAmount)}" placeholder="Any" />
            </div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="admin-clear-tx-filters">Reset Search &amp; Filters</button>
        </div>

        <div class="col">
          ${filteredTxs.length === 0
            ? `<div class="card text-xs text-sage">No transactions match your search and filter criteria.</div>`
            : filteredTxs.slice(0, 60).map(adminTxCardHtml).join("")}
        </div>
      ` : ""}

      ${activeTab === "machines" ? `
        <div class="card highlighted col">
          <div class="fw-bold">Publish Platform Announcement</div>
          <form id="form-admin-announcement" class="col">
            <input name="title" class="input" required placeholder="Announcement title" />
            <textarea name="body" rows="2" class="textarea" required placeholder="Announcement message for members..."></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Publish Announcement</button>
          </form>
        </div>

        ${state.announcements.length > 0 ? `
          <div class="fw-bold">Manage Announcements (${state.announcements.length})</div>
          <div class="col">
            ${state.announcements.map((a) => `
              <div class="card row-between">
                <div style="min-width:0;flex:1;">
                  <div class="fw-bold text-sm">${escapeHtml(a.title)}</div>
                  <div class="text-xs text-sage">${escapeHtml(a.body)}</div>
                </div>
                <button class="btn ${a.isActive ? "btn-outline" : "btn-ghost"} btn-sm"
                  data-action="admin-toggle-announcement"
                  data-id="${escapeHtml(a.id)}"
                  data-active="${a.isActive ? "0" : "1"}">
                  ${a.isActive ? "Pause" : "Activate"}
                </button>
              </div>
            `).join("")}
          </div>
        ` : ""}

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
              <div class="field">
                <label>Package Name</label>
                <input name="name" class="input" required minlength="3" value="${escapeHtml(m.name)}" />
              </div>
              <div class="field">
                <label>Description</label>
                <input name="description" class="input" required minlength="6" value="${escapeHtml(m.description)}" />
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

      ${activeTab === "audits" ? `
        <div class="fw-bold">Support Tickets Queue (${state.supportTickets.length})</div>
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

        <div class="fw-bold" style="margin-top:8px;">Immutable Audit Logs (${state.auditLogs.length})</div>
        <div class="col">
          ${state.auditLogs.length === 0
            ? `<div class="card text-xs text-sage">No audit log entries recorded yet.</div>`
            : state.auditLogs.slice(0, 60).map((log) => `
              <div class="card col" style="padding:12px;">
                <div class="row-between">
                  <span class="mono text-xs text-neon fw-bold">${escapeHtml(log.action)}</span>
                  ${pillHtml(log.actorRole, "neutral")}
                </div>
                ${log.actorName || log.actorEmail ? `<div class="text-xs text-sage">Actor: ${escapeHtml(log.actorName || "")} ${log.actorEmail ? `(${escapeHtml(log.actorEmail)})` : ""}</div>` : ""}
                <div class="text-xs">${escapeHtml(log.details)}</div>
                <div class="text-xs mono text-sage">${escapeHtml(formatDateTime(log.createdAt))} • SHA256:${escapeHtml(log.checksum.slice(0, 14))}…</div>
              </div>
            `).join("")}
        </div>
      ` : ""}
    </div>
  `;
}

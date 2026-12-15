import { MPESA_DEPOSIT_PHONE } from "./seed.js";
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

function statusTone(status) {
  switch (status) {
    case "VERIFIED":
    case "VERIFIED_CREDITED":
    case "COMPLETED":
    case "PAID":
    case "RESOLVED":
    case "CREDITED":
    case "REGISTERED":
      return "emerald";
    case "CALLBACK_RECEIVED":
    case "APPROVED":
      return "neon";
    case "PENDING_CONFIRMATION":
    case "STK_PUSH_SENT":
    case "PENDING_APPROVAL":
    case "PENDING":
    case "OPEN":
    case "IN_REVIEW":
      return "amber";
    default:
      return "coral";
  }
}

function isPendingDepositStatus(status) {
  const s = String(status || "").toUpperCase();
  return s === "PENDING_CONFIRMATION" || s === "STK_PUSH_SENT" || s === "CALLBACK_RECEIVED" || s === "PENDING";
}

function depositStatusLabel(status) {
  if (isPendingDepositStatus(status)) return "PENDING";
  if (status === "VERIFIED_CREDITED" || status === "APPROVED") return "APPROVED & CREDITED";
  if (status === "REJECTED") return "REJECTED";
  return status;
}

export function renderWalletScreen({ state, user }) {
  const deposits = state.deposits.filter((d) => d.userId === user.id);
  const withdrawals = state.withdrawals.filter((w) => w.userId === user.id);
  const txs = state.transactions.filter((t) => t.userId === user.id);

  return `
    <div class="page-container">
      <div>
        <h1 class="display-title">Wallet &amp; M-Pesa</h1>
        <div class="text-xs text-sage">PostgreSQL server-verified ledger • Zero client balance editing</div>
      </div>

      <div class="hero-card">
        <div class="hero-card-bg col">
          <div class="row-between">
            <span class="mono text-xs text-sage">AVAILABLE BALANCE</span>
            ${pillHtml(user.verificationStatus, user.verificationStatus === "VERIFIED" ? "emerald" : "amber")}
          </div>
          <div class="display-amount">${escapeHtml(formatKes(user.availableBalanceKes))}</div>
          ${kvRowHtml("Pending Withdrawal Hold", formatKes(user.pendingBalanceKes), "text-amber")}
          ${kvRowHtml("Verified Deposits", formatKes(user.verifiedDepositsKes))}
          ${kvRowHtml("Verified Distributions", formatKes(user.totalDistributionsKes), "text-neon")}
          ${kvRowHtml("Completed Withdrawals", formatKes(user.totalWithdrawalsKes))}
          <div class="row" style="margin-top:10px;">
            <button class="btn btn-primary" style="flex:1;" data-action="nav" data-route="deposit">Deposit (M-Pesa)</button>
            <button class="btn btn-outline" style="flex:1;" data-action="nav" data-route="withdraw">Withdraw</button>
          </div>
        </div>
      </div>

      <div class="card highlighted col">
        <div class="row-between">
          <div>
            <div class="fw-bold text-sm">M-Pesa Send Money Deposit</div>
            <div class="text-xs text-sage">Send Money to <span class="mono text-neon fw-bold">${MPESA_DEPOSIT_PHONE}</span> &amp; paste your M-Pesa code</div>
          </div>
          ${pillHtml("SEND MONEY", "emerald")}
        </div>
        <div class="text-xs text-sage">
          1. Open M-Pesa → <strong>Send Money</strong> → <span class="mono text-neon fw-bold">${MPESA_DEPOSIT_PHONE}</span>.<br/>
          2. Paste your M-Pesa confirmation code in <strong>Deposit (M-Pesa)</strong>.<br/>
          3. Wait for admin confirmation — once approved, your account balance is updated.
        </div>
        <div class="row" style="margin-top:4px;">
          <button class="btn btn-primary btn-sm" style="flex:1;" data-action="nav" data-route="deposit">Submit M-Pesa Code</button>
          <button class="btn btn-outline btn-sm" data-action="copy-mpesa-number">Copy ${MPESA_DEPOSIT_PHONE}</button>
        </div>
      </div>

      <div class="row-between">
        <div class="fw-bold">M-Pesa Deposits</div>
        <div class="row">
          ${pillHtml("LIVE SYNC", "neon")}
          <button class="btn btn-ghost btn-sm" data-action="nav" data-route="deposit">Details</button>
        </div>
      </div>

      <div class="col">
        ${deposits.length === 0
          ? `<div class="card text-xs text-sage">No M-Pesa deposits submitted yet.</div>`
          : deposits.slice(0, 6).map((d) => `
            <div class="card col">
              <div class="row-between">
                <div style="min-width:0;flex:1;">
                  <div class="fw-bold text-sm">${escapeHtml(formatKes(d.amountKes))} • ${escapeHtml(maskPhone(d.mpesaPhone))}</div>
                  ${d.mpesaReceiptNumber ? `<div class="text-xs mono text-neon">M-Pesa Code: ${escapeHtml(d.mpesaReceiptNumber)}</div>` : ""}
                  ${d.mpesaSmsMessage ? `<div class="text-xs text-sage" style="margin-top:3px;word-break:break-word;">SMS: ${escapeHtml(d.mpesaSmsMessage)}</div>` : ""}
                  <div class="text-xs text-sage">${escapeHtml(formatDateTime(d.createdAt))}</div>
                  ${isPendingDepositStatus(d.status) ? `<div class="text-xs text-amber">Pending — awaiting admin verification</div>` : ""}
                  ${d.failureReason ? `<div class="text-xs text-coral">Rejected: ${escapeHtml(d.failureReason)}</div>` : ""}
                </div>
                ${pillHtml(depositStatusLabel(d.status), statusTone(d.status))}
              </div>
            </div>
          `).join("")}
      </div>

      <div class="row-between">
        <div class="fw-bold">Recent Withdrawals</div>
        <button class="btn btn-ghost btn-sm" data-action="nav" data-route="withdraw">Manage</button>
      </div>

      <div class="col">
        ${withdrawals.length === 0
          ? `<div class="card text-xs text-sage">No withdrawal requests submitted yet.</div>`
          : withdrawals.slice(0, 4).map((w) => `
            <div class="card col">
              <div class="row-between">
                <div>
                  <div class="fw-bold text-sm">${escapeHtml(formatKes(w.amountKes))} → ${escapeHtml(maskPhone(w.mpesaPhone))}</div>
                  <div class="text-xs text-sage">${escapeHtml(w.scheduledWindow)} • ${escapeHtml(formatDateTime(w.requestedAt))}</div>
                  ${w.mpesaB2cReceipt ? `<div class="text-xs mono text-neon">M-Pesa Receipt: ${escapeHtml(w.mpesaB2cReceipt)}</div>` : ""}
                  ${w.rejectionReason ? `<div class="text-xs text-coral">Reason: ${escapeHtml(w.rejectionReason)}</div>` : ""}
                </div>
                ${pillHtml(w.status, statusTone(w.status))}
              </div>
            </div>
          `).join("")}
      </div>

      <div class="row-between">
        <div class="fw-bold">Immutable Transaction Ledger</div>
        <button class="btn btn-ghost btn-sm" data-action="nav" data-route="transactions">Full History</button>
      </div>

      <div class="col">
        ${txs.length === 0
          ? `<div class="card text-xs text-sage">No ledger entries yet.</div>`
          : txs.slice(0, 5).map(transactionCardHtml).join("")}
      </div>
    </div>
  `;
}

export function renderDepositScreen({ state, user }) {
  const deposits = state.deposits.filter((d) => d.userId === user.id);
  const pendingDeposits = deposits.filter((d) => isPendingDepositStatus(d.status));
  const pendingCount = pendingDeposits.length;
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">M-Pesa Send Money Deposit</div>
          <div class="topbar-sub">Send to ${MPESA_DEPOSIT_PHONE} &amp; Paste M-Pesa SMS / Code</div>
        </div>
      </div>
      ${pillHtml("LIVE SYNC", "neon")}
    </div>
    <div class="page-container">
      <div class="hero-card">
        <div class="hero-card-bg col">
          <div class="row-between">
            <span class="mono text-xs text-sage">M-PESA SEND MONEY NUMBER</span>
            ${pillHtml("INSTANT UPDATE", "emerald")}
          </div>
          <div class="row-between" style="align-items:center;margin-top:4px;">
            <div class="display-amount mono text-neon">${MPESA_DEPOSIT_PHONE}</div>
            <button type="button" class="btn btn-outline btn-sm" data-action="copy-mpesa-number">Copy Number</button>
          </div>
          <div class="text-xs text-sage" style="line-height:1.55;">
            <strong>Step 1:</strong> Open M-Pesa → <strong>Send Money</strong> → enter <strong>${MPESA_DEPOSIT_PHONE}</strong>.<br/>
            <strong>Step 2:</strong> Send your deposit amount in KSh.<br/>
            <strong>Step 3:</strong> Copy and paste your <strong>full M-Pesa SMS message</strong> or confirmation code (e.g. <span class="mono">UCK8912XYZ</span>) below.<br/>
            <strong>Step 4:</strong> Your payment stays marked <strong>PENDING</strong> until admin approves it, then your balance updates live.
          </div>
        </div>
      </div>

      ${pendingCount > 0 ? `
        <div class="card highlighted col">
          <div class="row-between">
            <div class="fw-bold text-amber">${pendingCount} Pending Payment${pendingCount > 1 ? "s" : ""} Detected</div>
            <button type="button" class="btn btn-outline btn-sm" data-action="sync-now">Check Status</button>
          </div>
          <div class="text-xs text-sage">
            ${pendingDeposits.slice(0, 3).map((d) => `<span class="mono text-neon">${escapeHtml(d.mpesaReceiptNumber || "M-PESA")}</span> (${escapeHtml(formatKes(d.amountKes))})`).join(", ")} ${pendingCount > 3 ? `and ${pendingCount - 3} more ` : ""}— marked <strong>PENDING</strong> until admin approves.
          </div>
        </div>
      ` : ""}

      <div class="card col">
        <div class="fw-bold">Paste M-Pesa SMS Message or Code</div>
        <form id="form-manual-deposit" class="col">
          <div class="field">
            <label for="dep-code">M-Pesa SMS Message or Confirmation Code</label>
            <textarea id="dep-code" name="mpesaCode" rows="3" class="textarea mono" required placeholder="Paste full M-Pesa message (e.g. UCK8912XYZ Confirmed. Ksh500.00 sent to 0748185616...) OR just code e.g. UCK8912XYZ"></textarea>
            <div id="dep-sms-preview" class="text-xs text-sage">Paste your Safaricom SMS or code to detect it as Pending for admin approval.</div>
          </div>
          <div class="field">
            <label for="dep-amount">Amount Sent (KSh)</label>
            <input id="dep-amount" name="amount" type="number" min="10" step="0.01" class="input" required placeholder="e.g. 500" />
          </div>
          <div class="field">
            <label for="dep-phone">Your M-Pesa Phone Number</label>
            <input id="dep-phone" name="phone" class="input" required value="${escapeHtml(user.mpesaNumber || user.phoneNumber || "")}" placeholder="07XX XXX XXX" />
          </div>
          <button type="submit" class="btn btn-primary btn-full">Submit M-Pesa Code (Pending Approval)</button>
        </form>
      </div>

      <div class="row-between">
        <div class="fw-bold">Your Deposit Submissions</div>
        <div class="text-xs mono text-neon">Wallet: ${escapeHtml(formatKes(user.availableBalanceKes))}</div>
      </div>
      <div class="col">
        ${deposits.length === 0
          ? `<div class="card text-xs text-sage">No deposit submissions recorded yet.</div>`
          : deposits.map((d) => `
            <div class="card col">
              <div class="row-between">
                <div style="min-width:0;flex:1;">
                  <div class="fw-bold">${escapeHtml(formatKes(d.amountKes))}</div>
                  ${d.mpesaReceiptNumber ? `<div class="text-xs mono text-neon">M-Pesa Code: ${escapeHtml(d.mpesaReceiptNumber)}</div>` : ""}
                  ${d.mpesaSmsMessage ? `<div class="text-xs text-sage" style="margin-top:3px;word-break:break-word;">SMS: ${escapeHtml(d.mpesaSmsMessage)}</div>` : ""}
                  <div class="text-xs text-sage">From ${escapeHtml(maskPhone(d.mpesaPhone))} • ${escapeHtml(formatDateTime(d.createdAt))}</div>
                  ${isPendingDepositStatus(d.status) ? `<div class="text-xs text-amber">Pending — awaiting admin verification</div>` : ""}
                  ${d.adminNote ? `<div class="text-xs text-emerald">Admin Note: ${escapeHtml(d.adminNote)}</div>` : ""}
                  ${d.failureReason ? `<div class="text-xs text-coral">Rejected: ${escapeHtml(d.failureReason)}</div>` : ""}
                </div>
                ${pillHtml(depositStatusLabel(d.status), statusTone(d.status))}
              </div>
            </div>
          `).join("")}
      </div>
    </div>
  `;
}

export function renderWithdrawScreen({ state, user, idempotencyKey }) {
  const cfg = state.platformConfig;
  const userWithdrawals = state.withdrawals.filter((w) => w.userId === user.id);
  const hasPending = userWithdrawals.some((w) => w.status === "PENDING_APPROVAL" || w.status === "APPROVED");
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const usedToday = state.withdrawals
    .filter((w) => w.requestedAt >= startOfDay.getTime() && w.status !== "REJECTED")
    .reduce((sum, w) => sum + w.amountKes, 0);
  const remainingDailyCap = Math.max(0, cfg.maxPlatformDailyWithdrawalKes - usedToday);
  const canSubmit =
    user.verificationStatus === "VERIFIED" &&
    !hasPending &&
    user.availableBalanceKes >= cfg.minWithdrawalKes;

  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Request Withdrawal</div>
          <div class="topbar-sub">${escapeHtml(cfg.withdrawalDayOne)} &amp; ${escapeHtml(cfg.withdrawalDayTwo)} Payout Schedule</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="hero-card">
        <div class="hero-card-bg col">
          <div class="mono text-xs text-sage">WITHDRAWAL POLICY &amp; LIMITS</div>
          ${kvRowHtml("Available Balance", formatKes(user.availableBalanceKes), "text-neon")}
          ${kvRowHtml("Minimum Withdrawal", formatKesCompact(cfg.minWithdrawalKes))}
          ${kvRowHtml("Platform Daily Cap", formatKesCompact(cfg.maxPlatformDailyWithdrawalKes))}
          ${kvRowHtml("Remaining Cap Today", formatKesCompact(remainingDailyCap), "text-emerald")}
          ${kvRowHtml("Processing Days", `${cfg.withdrawalDayOne} & ${cfg.withdrawalDayTwo}`)}
          ${kvRowHtml("Registered M-Pesa", user.mpesaNumber ? maskPhone(user.mpesaNumber) : "Not set")}
        </div>
      </div>

      ${user.verificationStatus !== "VERIFIED" ? `
        <div class="card col">
          <div class="fw-bold text-amber">KYC Verification Required Before Withdrawal</div>
          <div class="text-xs text-sage">Submit your National ID / Passport reference in Verification and await Admin compliance approval.</div>
          <button class="btn btn-outline btn-full" data-action="nav" data-route="verification">Go to Verification</button>
        </div>` : ""}

      ${hasPending ? `
        <div class="card col">
          <div class="fw-bold text-amber">Active Withdrawal Request Pending</div>
          <div class="text-xs text-sage">
            Duplicate withdrawal requests are blocked while your current request is awaiting Admin review.
          </div>
        </div>` : ""}

      <div class="card col">
        <div class="fw-bold">Submit M-Pesa Withdrawal</div>
        <form id="form-withdraw" class="col">
          <input type="hidden" name="idempotencyKey" value="${escapeHtml(idempotencyKey)}" />
          <div class="field">
            <label for="wd-amount">Amount (Min ${escapeHtml(formatKesCompact(cfg.minWithdrawalKes))})</label>
            <input id="wd-amount" name="amount" type="number" min="${cfg.minWithdrawalKes}" step="1" class="input" required placeholder="500" />
          </div>
          <div class="field">
            <label for="wd-phone">Registered Kenyan M-Pesa Number</label>
            <input id="wd-phone" name="phone" class="input" required value="${escapeHtml(user.mpesaNumber)}" />
          </div>
          <div class="text-xs mono text-sage">Idempotency Token: ${escapeHtml(idempotencyKey)}</div>
          <button type="submit" class="btn btn-primary btn-full" ${canSubmit ? "" : "disabled"}>
            Submit Withdrawal Request
          </button>
        </form>
      </div>

      <div class="fw-bold">Your Withdrawal History</div>
      <div class="col">
        ${userWithdrawals.length === 0
          ? `<div class="card text-xs text-sage">No withdrawal requests recorded yet.</div>`
          : userWithdrawals.map((w) => `
            <div class="card col">
              <div class="row-between">
                <div>
                  <div class="fw-bold">${escapeHtml(formatKes(w.amountKes))}</div>
                  <div class="text-xs text-sage">${escapeHtml(maskPhone(w.mpesaPhone))} • ${escapeHtml(formatDateTime(w.requestedAt))}</div>
                  ${w.mpesaB2cReceipt ? `<div class="text-xs mono text-neon">M-Pesa Receipt: ${escapeHtml(w.mpesaB2cReceipt)}</div>` : ""}
                  ${w.rejectionReason ? `<div class="text-xs text-coral">Rejected: ${escapeHtml(w.rejectionReason)}</div>` : ""}
                </div>
                ${pillHtml(w.status, statusTone(w.status))}
              </div>
            </div>
          `).join("")}
      </div>
    </div>
  `;
}

export function renderProfileScreen({ state, user, isStandalone, canInstall }) {
  const unread = state.notifications.filter((n) => n.userId === user.id && !n.isRead).length;
  const isAdmin = user.role === "super_admin" || user.role === "finance_admin" || user.role === "operations_admin";
  return `
    <div class="page-container">
      <div>
        <h1 class="display-title">Member Profile</h1>
        <div class="text-xs text-sage">Identity, M-Pesa payout method &amp; compliance controls</div>
      </div>

      <div class="hero-card">
        <div class="hero-card-bg col">
          <div class="row-between">
            <div>
              <div class="display-title">${escapeHtml(user.fullName)}</div>
              <div class="mono text-xs text-neon">${escapeHtml(user.memberId)}</div>
            </div>
            ${pillHtml(user.verificationStatus, statusTone(user.verificationStatus))}
          </div>
          ${kvRowHtml("Email", user.email)}
          ${kvRowHtml("Account Role", user.role.toUpperCase())}
          ${kvRowHtml("Registered Phone", user.phoneNumber ? maskPhone(user.phoneNumber) : "Not set")}
          ${kvRowHtml("Referral Code", user.referralCode, "text-neon")}
          ${kvRowHtml("KYC Ref", user.kycDocumentRef || "Not submitted")}
        </div>
      </div>

      <div class="card col">
        <div class="fw-bold text-sm">Registered M-Pesa Payout Number</div>
        <form id="form-update-mpesa" class="row">
          <input name="mpesaPhone" class="input" style="flex:1;" value="${escapeHtml(user.mpesaNumber)}" required placeholder="0712345678" />
          <button type="submit" class="btn btn-outline btn-sm">Save</button>
        </form>
      </div>

      <div class="card col" style="gap:10px;">
        <div class="fw-bold text-sm">Account &amp; Platform Menu</div>
        <button class="btn btn-ghost btn-full" style="justify-content:space-between;" data-action="nav" data-route="verification">
          <span>Account Verification (KYC)</span>
          <span class="text-neon">${escapeHtml(user.verificationStatus)} →</span>
        </button>
        <button class="btn btn-ghost btn-full" style="justify-content:space-between;" data-action="nav" data-route="security">
          <span>Password &amp; Session Security</span>
          <span class="text-sage">Manage →</span>
        </button>
        <button class="btn btn-ghost btn-full" style="justify-content:space-between;" data-action="nav" data-route="transactions">
          <span>Immutable Transaction History</span>
          <span class="text-sage">Ledger →</span>
        </button>
        <button class="btn btn-ghost btn-full" style="justify-content:space-between;" data-action="nav" data-route="referrals">
          <span>Referrals &amp; Marketing Budget</span>
          <span class="text-neon">${escapeHtml(user.referralCode)} →</span>
        </button>
        <button class="btn btn-ghost btn-full" style="justify-content:space-between;" data-action="nav" data-route="notifications">
          <span>Notifications ${unread > 0 ? `(${unread} unread)` : ""}</span>
          <span class="text-sage">Inbox →</span>
        </button>
        <button class="btn btn-ghost btn-full" style="justify-content:space-between;" data-action="nav" data-route="support">
          <span>Customer Support Desk</span>
          <span class="text-sage">Tickets →</span>
        </button>
        <button class="btn btn-ghost btn-full" style="justify-content:space-between;" data-action="nav" data-route="legal">
          <span>Legal, Disclosures &amp; Privacy</span>
          <span class="text-sage">Read →</span>
        </button>
        ${!isStandalone ? `
          <button class="btn btn-outline btn-full" style="justify-content:space-between;" data-action="${canInstall ? "install-pwa" : "open-install-guide"}">
            <span>Install MACHINAX PWA on Android</span>
            <span class="text-neon">${canInstall ? "Install →" : "Guide →"}</span>
          </button>` : ""}
        ${isAdmin ? `
          <button class="btn btn-outline btn-full" style="justify-content:space-between;" data-action="nav" data-route="admin">
            <span>Admin Governance Portal</span>
            <span class="text-amber">${escapeHtml(user.role)} →</span>
          </button>` : ""}
      </div>

      <button class="btn btn-danger btn-full" data-action="member-logout">Sign Out</button>
    </div>
  `;
}

export function renderReferralsScreen({ state, user }) {
  const cfg = state.platformConfig;
  const remainingBudget = Math.max(0, cfg.marketingBudgetKes - cfg.marketingBudgetSpentKes);
  const myRefs = state.referrals.filter((r) => r.referrerUserId === user.id);

  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Referrals &amp; Marketing Pool</div>
          <div class="topbar-sub">Funded strictly from Approved Marketing Budget</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="hero-card">
        <div class="hero-card-bg col">
          <div class="mono text-xs text-sage">YOUR UNIQUE REFERRAL CODE</div>
          <div class="display-amount text-neon">${escapeHtml(user.referralCode)}</div>
          <div class="row">
            <button class="btn btn-primary" style="flex:1;" data-action="copy-ref" data-code="${escapeHtml(user.referralCode)}">Copy Referral Link</button>
            <button class="btn btn-outline" data-action="share-ref" data-code="${escapeHtml(user.referralCode)}">Share</button>
          </div>
        </div>
      </div>

      <div class="card col">
        <div class="fw-bold">Approved Marketing Budget Compliance</div>
        ${kvRowHtml("Marketing Budget Cap", formatKesCompact(cfg.marketingBudgetKes))}
        ${kvRowHtml("Marketing Spent to Date", formatKesCompact(cfg.marketingBudgetSpentKes))}
        ${kvRowHtml("Remaining Bonus Pool", formatKesCompact(remainingBudget), "text-neon")}
        ${kvRowHtml("Configured Bonus Rate", formatKesCompact(cfg.referralBonusKes))}
        ${kvRowHtml("Your Referral Earnings", formatKes(user.referralBonusEarnedKes), "text-emerald")}
        <div class="text-xs text-amber" style="margin-top:4px;">
          Anti-Pyramid Safeguard: Referral incentives are paid strictly from MACHINAX's approved marketing budget — never from new members' deposits or machine purchases.
        </div>
      </div>

      <div class="fw-bold">Referred Members (${myRefs.length})</div>
      <div class="col">
        ${myRefs.length === 0
          ? `<div class="card text-xs text-sage">Share your code ${escapeHtml(user.referralCode)} to invite Kenyan members.</div>`
          : myRefs.map((r) => `
            <div class="card row-between">
              <div>
                <div class="fw-bold text-sm">${escapeHtml(r.referredMemberName)}</div>
                <div class="text-xs mono text-sage">${escapeHtml(r.referredMemberId)} • ${escapeHtml(formatDateTime(r.createdAt))}</div>
                <div class="text-xs text-sage">${escapeHtml(r.budgetSource)}</div>
              </div>
              <div style="text-align:right;">
                <div class="mono fw-bold text-neon">+${escapeHtml(formatKesCompact(r.bonusAmountKes))}</div>
                ${pillHtml(r.status, statusTone(r.status))}
              </div>
            </div>
          `).join("")}
      </div>
    </div>
  `;
}

export function renderNotificationsScreen({ state, user }) {
  const items = state.notifications.filter((n) => n.userId === user.id);
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Notifications</div>
          <div class="topbar-sub">Distributions, payouts &amp; compliance alerts</div>
        </div>
      </div>
      <button class="btn btn-ghost btn-sm" data-action="mark-notifs-read">Mark Read</button>
    </div>
    <div class="page-container">
      <div class="col">
        ${items.length === 0
          ? `<div class="card text-xs text-sage">No notifications yet.</div>`
          : items.map((n) => `
            <div class="card ${n.isRead ? "" : "highlighted"} col">
              <div class="row-between">
                <div class="fw-bold text-sm">${escapeHtml(n.title)}</div>
                ${pillHtml(n.category, n.isRead ? "neutral" : "neon")}
              </div>
              <div class="text-xs text-sage">${escapeHtml(n.message)}</div>
              <div class="text-xs mono text-sage">${escapeHtml(formatDateTime(n.createdAt))}</div>
            </div>
          `).join("")}
      </div>
    </div>
  `;
}

export function renderSupportScreen({ state, user }) {
  const tickets = state.supportTickets.filter((t) => t.userId === user.id);
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Customer Support</div>
          <div class="topbar-sub">Disputes, M-Pesa reconciliation &amp; contract help</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="card highlighted col">
        <div class="fw-bold">Open a Support Ticket</div>
        <form id="form-support-ticket" class="col">
          <div class="field">
            <label for="sup-cat">Category</label>
            <select id="sup-cat" name="category" class="select">
              <option value="Wallet & Deposits">Wallet &amp; Deposits</option>
              <option value="Withdrawals & M-Pesa">Withdrawals &amp; M-Pesa</option>
              <option value="Machine Contracts">Machine Contracts</option>
              <option value="Account & KYC">Account &amp; KYC</option>
            </select>
          </div>
          <div class="field">
            <label for="sup-sub">Subject</label>
            <input id="sup-sub" name="subject" class="input" required minlength="3" placeholder="e.g. Verification status question" />
          </div>
          <div class="field">
            <label for="sup-msg">Message</label>
            <textarea id="sup-msg" name="message" rows="3" class="textarea" required minlength="8" placeholder="Describe your question or reference..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Submit Support Ticket</button>
        </form>
      </div>

      <div class="fw-bold">Your Tickets (${tickets.length})</div>
      <div class="col">
        ${tickets.length === 0
          ? `<div class="card text-xs text-sage">No support tickets submitted yet.</div>`
          : tickets.map((t) => `
            <div class="card col">
              <div class="row-between">
                <div class="fw-bold text-sm">${escapeHtml(t.subject)}</div>
                ${pillHtml(t.status, statusTone(t.status))}
              </div>
              <div class="text-xs text-sage">${escapeHtml(t.category)} • ${escapeHtml(formatDateTime(t.createdAt))}</div>
              <div class="text-sm">${escapeHtml(t.message)}</div>
              ${t.adminReply ? `
                <div class="card" style="background:var(--bg-forest-deep);padding:10px 12px;">
                  <div class="text-xs text-neon fw-bold">Admin Reply</div>
                  <div class="text-xs">${escapeHtml(t.adminReply)}</div>
                </div>` : ""}
            </div>
          `).join("")}
      </div>
    </div>
  `;
}

export function renderVerificationScreen({ user }) {
  const isVerified = user.verificationStatus === "VERIFIED";
  const isRejected = user.verificationStatus === "REJECTED";
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Account Verification</div>
          <div class="topbar-sub">Identity Reference &amp; Compliance</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="card highlighted col">
        <div class="row-between">
          <div class="fw-bold">Current KYC Status</div>
          ${pillHtml(user.verificationStatus, statusTone(user.verificationStatus))}
        </div>
        ${kvRowHtml("Member ID", user.memberId)}
        ${kvRowHtml("Registered Phone", user.phoneNumber ? maskPhone(user.phoneNumber) : "Not set")}
        ${kvRowHtml("Document Reference", user.kycDocumentRef || "Not submitted")}
        ${isRejected && user.kycRejectionReason ? kvRowHtml("Rejection Reason", user.kycRejectionReason, "text-coral") : ""}
      </div>

      ${isVerified ? `
        <div class="card text-sm text-emerald">
          Your member identity is verified by compliance.
        </div>
      ` : `
        ${isRejected ? `
          <div class="card text-xs text-coral">
            Your previous KYC submission was rejected${user.kycRejectionReason ? `: ${escapeHtml(user.kycRejectionReason)}` : ""}. Please submit a valid Kenyan National ID or Passport reference below.
          </div>
        ` : ""}
        <div class="card col">
          <div class="fw-bold">${isRejected ? "Resubmit Identity Reference" : user.kycDocumentRef ? "Update Identity Reference" : "Submit Identity Reference"}</div>
          <div class="text-xs text-sage">
            Accounts are marked VERIFIED directly by an authorized Compliance Admin.
          </div>
          <form id="form-verify-kyc" class="col">
            <div class="field">
              <label for="kyc-ref">Kenyan National ID or Passport Reference</label>
              <input id="kyc-ref" name="docRef" class="input" required minlength="4" value="${escapeHtml(String(user.kycDocumentRef || "").replace(/^KE-DOC-/, ""))}" placeholder="e.g. 34567890" />
            </div>
            <button type="submit" class="btn btn-primary btn-full">${user.kycDocumentRef && !isRejected ? "Update Identity Reference" : "Save Identity Reference"}</button>
          </form>
        </div>
      `}
    </div>
  `;
}

export function renderSecurityScreen({ user }) {
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Security &amp; Sessions</div>
          <div class="topbar-sub">Supabase Auth &amp; PostgreSQL Row Level Security</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="card col">
        <div class="fw-bold">Security Architecture</div>
        ${kvRowHtml("Authentication", "Supabase Auth (JWT + Auto-Refresh)")}
        ${kvRowHtml("Database Isolation", "PostgreSQL Row Level Security (RLS)")}
        ${kvRowHtml("Ledger Integrity", "Server-Computed SHA-256 Hashes")}
        ${kvRowHtml("Member Identifier", user.memberId)}
        <div class="text-xs text-sage">
          Your profile, wallet, and ledger rows are isolated server-side to your authenticated UID. Wallet balances cannot be altered from the browser.
        </div>
      </div>

      <div class="card highlighted col">
        <div class="fw-bold">Change Account Password</div>
        <form id="form-change-password" class="col">
          <div class="field">
            <label for="pwd-cur">Current Password</label>
            <input id="pwd-cur" name="currentPassword" type="password" class="input" required />
          </div>
          <div class="field">
            <label for="pwd-new">New Password (min 8 chars)</label>
            <input id="pwd-new" name="newPassword" type="password" class="input" required minlength="8" />
          </div>
          <button type="submit" class="btn btn-primary btn-full">Update Password</button>
        </form>
      </div>
    </div>
  `;
}

export function renderTransactionsScreen({ state, user, filter = "ALL" }) {
  const all = state.transactions.filter((t) => t.userId === user.id);
  const filtered = all.filter((t) => {
    if (filter === "ALL") return true;
    if (filter === "WITHDRAWAL") return t.type.startsWith("WITHDRAWAL");
    return t.type === filter;
  });
  const filters = [
    { id: "ALL", label: "All" },
    { id: "DEPOSIT", label: "Deposits" },
    { id: "MACHINE_PURCHASE", label: "Purchases" },
    { id: "REVENUE_DISTRIBUTION", label: "Distributions" },
    { id: "WITHDRAWAL", label: "Withdrawals" },
    { id: "REFERRAL_MARKETING_BONUS", label: "Referrals" }
  ];

  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Immutable Transaction Ledger</div>
          <div class="topbar-sub">${all.length} server-verified entries with SHA-256 hashes</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="chips-scroll">
        ${filters.map((f) => `
          <button class="chip ${filter === f.id ? "active" : ""}" data-action="tx-filter" data-filter="${f.id}">${escapeHtml(f.label)}</button>
        `).join("")}
      </div>
      <div class="col">
        ${filtered.length === 0
          ? `<div class="card text-xs text-sage">No transactions match this filter.</div>`
          : filtered.map((tx) => `
            <div class="col" style="gap:4px;">
              ${transactionCardHtml(tx)}
              <div class="text-xs mono text-sage" style="padding:0 6px;">SHA-256: ${escapeHtml(tx.immutableHash.slice(0, 24))}…</div>
            </div>
          `).join("")}
      </div>
    </div>
  `;
}

export function renderLegalScreen() {
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Legal &amp; Compliance Disclosures</div>
          <div class="topbar-sub">Kenya Operating &amp; Payment Terms</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="card highlighted col">
        <div class="fw-bold text-neon">1. Manual M-Pesa Confirmation &amp; Payouts</div>
        <div class="text-sm text-sage">
          Members send deposits via M-Pesa Send Money to <span class="mono">${MPESA_DEPOSIT_PHONE}</span> and submit their M-Pesa confirmation code for verification. Wallet balances and payouts are updated and approved exclusively by authorized Finance/Super Admins with immutable audit logs.
        </div>
      </div>
      <div class="card col">
        <div class="fw-bold">2. Non-Guaranteed Revenue-Sharing Terms</div>
        <div class="text-sm text-sage">
          Machine package projections (daily illustrative figures and contract payouts) are illustrative financial models only. Actual revenue-sharing distributions depend strictly on verified operating revenue after documented expenses and valid hardware revenue contracts.
        </div>
      </div>
      <div class="card col">
        <div class="fw-bold">3. Anti-Pyramid Referral Policy</div>
        <div class="text-sm text-sage">
          Referral rewards are disbursed exclusively from MACHINAX's approved corporate marketing budget and never funded from new member deposits or machine capital allocations.
        </div>
      </div>
      <div class="card col">
        <div class="fw-bold">4. Data Protection (Kenya DPA 2019)</div>
        <div class="text-sm text-sage">
          Member phone numbers, KYC references, and transaction records are isolated per authenticated account via PostgreSQL Row Level Security (RLS), TLS encryption, and server-side RBAC.
        </div>
      </div>
    </div>
  `;
}

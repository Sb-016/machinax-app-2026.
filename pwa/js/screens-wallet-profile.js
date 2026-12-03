import {
  escapeHtml,
  formatDateTime,
  formatKes,
  formatKesCompact,
  maskPhone
} from "./security.js";
import {
  demoBannerHtml,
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
      return "emerald";
    case "CALLBACK_RECEIVED":
    case "APPROVED":
      return "neon";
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

export function renderWalletScreen({ state, user }) {
  const cfg = state.platformConfig;
  const deposits = state.deposits.filter((d) => d.userId === user.id);
  const withdrawals = state.withdrawals.filter((w) => w.userId === user.id);
  const txs = state.transactions.filter((t) => t.userId === user.id);

  return `
    <div class="page-container">
      <div>
        <h1 class="display-title">Wallet &amp; M-Pesa</h1>
        <div class="text-xs text-sage">Safaricom Daraja architecture • Server-verified ledger</div>
      </div>

      ${demoBannerHtml(cfg.isDemoMode)}

      <div class="hero-card">
        <div class="hero-card-bg col">
          <div class="row-between">
            <span class="mono text-xs text-sage">AVAILABLE BALANCE (SIMULATED)</span>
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

      <div class="card col">
        <div class="row-between">
          <div>
            <div class="fw-bold text-sm">Safaricom Daraja API Architecture</div>
            <div class="text-xs text-sage">Never fakes instant payment success</div>
          </div>
          ${pillHtml("STAGED PIPELINE", "neon")}
        </div>
        <div class="text-xs text-sage">
          1. Client requests STK Push (<span class="mono">STK_PUSH_SENT</span>) via authenticated backend.<br/>
          2. Safaricom Daraja sends signed webhook callback (<span class="mono">CALLBACK_RECEIVED</span>).<br/>
          3. Server verifies <span class="mono">ResultCode == 0</span>, receipt, and amount before crediting (<span class="mono">VERIFIED_CREDITED</span>).
        </div>
      </div>

      <div class="row-between">
        <div class="fw-bold">M-Pesa Deposits Queue</div>
        <button class="btn btn-ghost btn-sm" data-action="nav" data-route="deposit">New Deposit</button>
      </div>

      <div class="col">
        ${deposits.length === 0
          ? `<div class="card text-xs text-sage">No M-Pesa deposits yet. Tap Deposit (M-Pesa) to test the staged Daraja callback flow.</div>`
          : deposits.slice(0, 6).map((d) => `
            <div class="card col">
              <div class="row-between">
                <div>
                  <div class="fw-bold text-sm">${escapeHtml(formatKes(d.amountKes))} • ${escapeHtml(maskPhone(d.mpesaPhone))}</div>
                  <div class="text-xs mono text-sage">${escapeHtml(d.checkoutRequestId)}</div>
                  ${d.mpesaReceiptNumber ? `<div class="text-xs mono text-neon">Receipt: ${escapeHtml(d.mpesaReceiptNumber)}</div>` : ""}
                </div>
                ${pillHtml(d.status, statusTone(d.status))}
              </div>
              <div class="row">
                ${d.status === "STK_PUSH_SENT" ? `
                  <button class="btn btn-outline btn-sm" style="flex:1;" data-action="sim-daraja-callback" data-id="${escapeHtml(d.id)}">Simulate Daraja Callback</button>
                  <button class="btn btn-danger btn-sm" data-action="fail-daraja-deposit" data-id="${escapeHtml(d.id)}">Fail</button>
                ` : ""}
                ${d.status === "CALLBACK_RECEIVED" ? `
                  <button class="btn btn-primary btn-sm" style="flex:1;" data-action="verify-daraja-deposit" data-id="${escapeHtml(d.id)}">Verify &amp; Credit Server-Side</button>
                ` : ""}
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
                  ${w.mpesaB2cReceipt ? `<div class="text-xs mono text-neon">B2C Receipt: ${escapeHtml(w.mpesaB2cReceipt)}</div>` : ""}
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
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">M-Pesa Daraja Deposit</div>
          <div class="topbar-sub">Staged STK Push &amp; Server Reconciliation</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      ${demoBannerHtml(state.platformConfig.isDemoMode)}

      <div class="card highlighted col">
        <div class="fw-bold">Initiate Demo M-Pesa STK Push</div>
        <div class="text-xs text-sage">
          Funds are never credited automatically on button tap. Complete the callback &amp; server-side verification steps below to credit your simulated wallet.
        </div>
        <form id="form-deposit" class="col" style="margin-top:6px;">
          <div class="field">
            <label for="dep-phone">Safaricom M-Pesa Phone</label>
            <input id="dep-phone" name="phone" class="input" required value="${escapeHtml(user.mpesaNumber)}" placeholder="0712345678 or +254712345678" />
          </div>
          <div class="field">
            <label for="dep-amount">Amount (KSh 100 – KSh 150,000)</label>
            <input id="dep-amount" name="amount" type="number" min="100" max="150000" step="1" class="input" required value="1000" />
          </div>
          <button type="submit" class="btn btn-primary btn-full">Send M-Pesa STK Push (Demo)</button>
        </form>
      </div>

      <div class="fw-bold">Active &amp; Recent Deposit Pipeline</div>
      <div class="col">
        ${deposits.length === 0
          ? `<div class="card text-xs text-sage">Submit the form above to initiate a simulated STK push.</div>`
          : deposits.map((d) => `
            <div class="card col">
              <div class="row-between">
                <div>
                  <div class="fw-bold">${escapeHtml(formatKes(d.amountKes))}</div>
                  <div class="text-xs mono text-sage">${escapeHtml(d.checkoutRequestId)} • ${escapeHtml(maskPhone(d.mpesaPhone))}</div>
                  ${d.mpesaReceiptNumber ? `<div class="text-xs mono text-neon">M-Pesa Receipt: ${escapeHtml(d.mpesaReceiptNumber)}</div>` : ""}
                  ${d.failureReason ? `<div class="text-xs text-coral">${escapeHtml(d.failureReason)}</div>` : ""}
                </div>
                ${pillHtml(d.status, statusTone(d.status))}
              </div>
              ${d.status === "STK_PUSH_SENT" ? `
                <div class="row">
                  <button class="btn btn-outline btn-sm" style="flex:1;" data-action="sim-daraja-callback" data-id="${escapeHtml(d.id)}">1. Simulate Daraja Callback</button>
                  <button class="btn btn-danger btn-sm" data-action="fail-daraja-deposit" data-id="${escapeHtml(d.id)}">Cancel / Fail</button>
                </div>` : ""}
              ${d.status === "CALLBACK_RECEIVED" ? `
                <button class="btn btn-primary btn-sm btn-full" data-action="verify-daraja-deposit" data-id="${escapeHtml(d.id)}">2. Verify Callback &amp; Credit Wallet</button>
              ` : ""}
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
      ${demoBannerHtml(cfg.isDemoMode)}

      <div class="hero-card">
        <div class="hero-card-bg col">
          <div class="mono text-xs text-sage">WITHDRAWAL POLICY &amp; LIMITS</div>
          ${kvRowHtml("Available Balance", formatKes(user.availableBalanceKes), "text-neon")}
          ${kvRowHtml("Minimum Withdrawal", formatKesCompact(cfg.minWithdrawalKes))}
          ${kvRowHtml("Platform Daily Cap", formatKesCompact(cfg.maxPlatformDailyWithdrawalKes))}
          ${kvRowHtml("Remaining Cap Today", formatKesCompact(remainingDailyCap), "text-emerald")}
          ${kvRowHtml("Processing Days", `${cfg.withdrawalDayOne} & ${cfg.withdrawalDayTwo}`)}
          ${kvRowHtml("Registered M-Pesa", maskPhone(user.mpesaNumber))}
        </div>
      </div>

      ${user.verificationStatus !== "VERIFIED" ? `
        <div class="card col">
          <div class="fw-bold text-amber">Verification Required Before Withdrawal</div>
          <div class="text-xs text-sage">Complete phone OTP &amp; KYC reference verification first.</div>
          <button class="btn btn-outline btn-full" data-action="nav" data-route="verification">Verify Account</button>
        </div>` : ""}

      ${hasPending ? `
        <div class="card col">
          <div class="fw-bold text-amber">Active Withdrawal Request Pending</div>
          <div class="text-xs text-sage">
            Duplicate withdrawal requests are blocked while your current request is awaiting Admin approval or B2C payout.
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
          <button type="submit" class="btn btn-primary btn-full" ${user.verificationStatus !== "VERIFIED" || hasPending ? "disabled" : ""}>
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
                  ${w.mpesaB2cReceipt ? `<div class="text-xs mono text-neon">B2C Receipt: ${escapeHtml(w.mpesaB2cReceipt)}</div>` : ""}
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
            ${pillHtml(user.verificationStatus, user.verificationStatus === "VERIFIED" ? "emerald" : "amber")}
          </div>
          ${kvRowHtml("Email", user.email)}
          ${kvRowHtml("Registered Phone", maskPhone(user.phoneNumber))}
          ${kvRowHtml("Referral Code", user.referralCode, "text-neon")}
          ${kvRowHtml("KYC Ref", user.kycDocumentRef || "Pending submission")}
        </div>
      </div>

      <div class="card col">
        <div class="fw-bold text-sm">Registered M-Pesa Payout Number</div>
        <form id="form-update-mpesa" class="row">
          <input name="mpesaPhone" class="input" style="flex:1;" value="${escapeHtml(user.mpesaNumber)}" required />
          <button type="submit" class="btn btn-outline btn-sm">Save</button>
        </form>
      </div>

      <div class="card col" style="gap:10px;">
        <div class="fw-bold text-sm">Account &amp; Platform Menu</div>
        <button class="btn btn-ghost btn-full" style="justify-content:space-between;" data-action="nav" data-route="verification">
          <span>Account Verification (KYC &amp; OTP)</span>
          <span class="text-neon">${user.verificationStatus === "VERIFIED" ? "Verified →" : "Verify →"}</span>
        </button>
        <button class="btn btn-ghost btn-full" style="justify-content:space-between;" data-action="nav" data-route="security">
          <span>Password &amp; Crypto Security</span>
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
        <button class="btn btn-outline btn-full" style="justify-content:space-between;" data-action="nav" data-route="admin">
          <span>Secure Admin Governance Portal</span>
          <span class="text-amber">Admin →</span>
        </button>
      </div>

      <button class="btn btn-danger btn-full" data-action="member-logout">Sign Out of Member Session</button>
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
      ${demoBannerHtml(cfg.isDemoMode)}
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
        ${kvRowHtml("Bonus Per Qualified Signup", formatKesCompact(cfg.referralBonusKes))}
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
                ${pillHtml(r.status, "emerald")}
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
            <input id="sup-sub" name="subject" class="input" required minlength="3" placeholder="e.g. Callback reconciliation query" />
          </div>
          <div class="field">
            <label for="sup-msg">Message</label>
            <textarea id="sup-msg" name="message" rows="3" class="textarea" required minlength="8" placeholder="Describe your question or transaction reference..."></textarea>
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

export function renderVerificationScreen({ user, demoOtp, otpSent, otpVerified }) {
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Account Verification</div>
          <div class="topbar-sub">Kenyan Phone OTP &amp; Identity Reference</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      ${demoBannerHtml(true)}
      <div class="card highlighted col">
        <div class="row-between">
          <div class="fw-bold">Current Status</div>
          ${pillHtml(user.verificationStatus, user.verificationStatus === "VERIFIED" ? "emerald" : "amber")}
        </div>
        ${kvRowHtml("Member ID", user.memberId)}
        ${kvRowHtml("Registered Phone", maskPhone(user.phoneNumber))}
        ${kvRowHtml("Document Reference", user.kycDocumentRef || "Not submitted")}
      </div>

      <div class="card col">
        <div class="fw-bold">Step 1: Kenyan Phone Demo OTP</div>
        <div class="text-xs text-sage">Verify possession of ${escapeHtml(maskPhone(user.phoneNumber))}.</div>
        <div class="row">
          <button class="btn btn-outline btn-sm" data-action="send-demo-otp">${otpSent ? "Resend Demo OTP" : "Send Demo OTP"}</button>
          ${otpVerified ? pillHtml("OTP VERIFIED", "emerald") : ""}
        </div>
        ${otpSent && !otpVerified ? `
          <div class="text-xs text-amber">Demo OTP Code (for testing): <span class="mono fw-bold">${escapeHtml(demoOtp)}</span></div>
          <form id="form-verify-otp" class="row">
            <input name="otp" class="input" style="flex:1;" placeholder="Enter 6-digit Demo OTP" required />
            <button type="submit" class="btn btn-primary btn-sm">Confirm OTP</button>
          </form>
        ` : ""}
      </div>

      <div class="card col">
        <div class="fw-bold">Step 2: Identity Reference Submission</div>
        <form id="form-verify-kyc" class="col">
          <div class="field">
            <label for="kyc-ref">Kenyan National ID or Passport Reference</label>
            <input id="kyc-ref" name="docRef" class="input" required minlength="4" placeholder="e.g. 34567890" />
          </div>
          <button type="submit" class="btn btn-primary btn-full" ${otpVerified ? "" : "disabled"}>
            Submit Verification
          </button>
        </form>
      </div>
    </div>
  `;
}

export function renderSecurityScreen({ user }) {
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" data-action="back" aria-label="Back">←</button>
        <div>
          <div class="topbar-title">Security &amp; Cryptography</div>
          <div class="topbar-sub">PBKDF2 key derivation &amp; immutable hashes</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="card col">
        <div class="fw-bold">Security Architecture</div>
        ${kvRowHtml("Password Derivation", "PBKDF2-HMAC-SHA256 (12,000 iter)")}
        ${kvRowHtml("Per-Account Salt", "16-byte CSPRNG")}
        ${kvRowHtml("Ledger & Audit Integrity", "SHA-256 Checksums")}
        ${kvRowHtml("Member Identifier", user.memberId)}
        <div class="text-xs text-sage">
          All state in this PWA Demo Mode persists locally in IndexedDB inside your browser. Zero API secrets or Daraja private keys are embedded in client files.
        </div>
      </div>

      <div class="card highlighted col">
        <div class="fw-bold">Change Member Password</div>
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
          <div class="topbar-sub">${all.length} append-only entries with SHA-256 hashes</div>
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
          <div class="topbar-sub">Kenya Operating &amp; Demo Mode Terms</div>
        </div>
      </div>
    </div>
    <div class="page-container">
      <div class="card highlighted col">
        <div class="fw-bold text-amber">1. Demo Mode &amp; Simulated Balances</div>
        <div class="text-sm text-sage">
          This MACHINAX Progressive Web App runs in Demo Mode for evaluation and architecture verification. Simulated Kenyan Shilling (KSh) balances, Daraja callbacks, and payouts do not constitute real funds or live M-Pesa transfers.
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
          Member phone numbers, KYC references, and transaction records are minimized, masked in public logs, and isolated per account. Production deployments enforce TLS encryption, Daraja webhook HMAC/IP verification, and server-side RBAC.
        </div>
      </div>
    </div>
  `;
}

import { repository, resolvePostAuthRoute } from "./repository.js";
import { ADMIN_ROLES, MPESA_DEPOSIT_PHONE } from "./seed.js";
import {
  calculateEarningsBreakdown,
  escapeHtml,
  formatKes,
  formatKesCompact,
  generateId,
  parseMpesaInput
} from "./security.js";
import { capitalBarHtml, kvRowHtml } from "./illustrations.js";
import {
  renderAuthScreen,
  renderCalculatorScreen,
  renderHomeScreen,
  renderMachineDetailScreen,
  renderMarketplaceScreen,
  renderMyMachinesScreen,
  renderPurchaseConfirmScreen
} from "./screens-member.js";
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
} from "./screens-wallet-profile.js";
import {
  getDirectAdminUrl,
  renderAdminDashboardScreen,
  renderAdminLoginScreen
} from "./screens-admin.js";

const PRIMARY_ROUTES = new Set(["home", "machines", "my-machines", "wallet", "profile"]);

const ui = {
  route: "home",
  history: [],
  authTab: "login",
  emailNotice: "",
  recoveryMode: false,
  recoverChannel: "email",
  recoverTarget: "",
  adminOtpEmail: "",
  adminAuthNotice: "",
  adminAuthError: "",
  marketCategory: "ALL",
  marketSearch: "",
  selectedMachineId: "MCH_01",
  myMachinesTab: "active",
  txFilter: "ALL",
  adminTab: "overview",
  adminUserSearch: "",
  adminUserStatusFilter: "ALL",
  adminSelectedMemberId: "",
  adminKycSearch: "",
  adminKycStatusFilter: "ALL",
  adminDepositStatusFilter: "ALL",
  adminDepositSearch: "",
  adminTxSearch: "",
  adminTxMemberFilter: "ALL",
  adminTxStatusFilter: "ALL",
  adminTxDateFrom: "",
  adminTxDateTo: "",
  adminTxMinAmount: "",
  adminTxMaxAmount: "",
  calcPrice: "200",
  calcPayout: "300",
  calcDays: "12",
  withdrawIdempotencyKey: generateId("IDEMP"),
  deferredInstallPrompt: null,
  isStandalone: window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true,
  modal: null // { type: "install-guide" | "reject-wd" | "paid-wd" | "approve-dep" | "reject-dep" | "fail-dep" | "update-balance" | "reject-kyc" | "edit-member", id?: string }
};

function showToast(message) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 4000);
}

function navigate(nextRoute, { pushHistory = true } = {}) {
  if (nextRoute === ui.route) return;
  if (pushHistory && ui.route) {
    ui.history.push(ui.route);
  }
  ui.route = nextRoute;
  if (nextRoute === "withdraw") {
    ui.withdrawIdempotencyKey = generateId("IDEMP");
  }
  if (PRIMARY_ROUTES.has(nextRoute)) {
    window.history.replaceState({ route: nextRoute }, "", `#${nextRoute}`);
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  renderApp();
}

function navigateBack() {
  if (ui.history.length > 0) {
    ui.route = ui.history.pop();
  } else {
    ui.route = repository.getCurrentUser() ? "home" : "auth";
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  renderApp();
}

function navItemsHtml(activeRoute, kind = "bottom") {
  const items = [
    { route: "home", label: "Home", icon: "⌂" },
    { route: "machines", label: "Machines", icon: "⚙" },
    { route: "my-machines", label: "My Units", icon: "◷" },
    { route: "wallet", label: "Wallet", icon: "◈" },
    { route: "profile", label: "Profile", icon: "◉" }
  ];
  return items
    .map((item) => {
      const cls = kind === "rail" ? "rail-item" : "nav-item";
      const active = activeRoute === item.route ? "active" : "";
      return `
        <button class="${cls} ${active}" data-action="nav" data-route="${item.route}">
          <span style="font-size:1.1rem;line-height:1;">${item.icon}</span>
          <span>${escapeHtml(item.label)}</span>
        </button>`;
    })
    .join("");
}

function renderModalHtml() {
  if (!ui.modal) return "";
  if (ui.modal.type === "install-guide") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card col">
          <div class="row-between">
            <div class="display-title">Install MACHINAX on Android</div>
            <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="text-sm text-sage">
            MACHINAX supports native-style standalone installation on Google Chrome for Android:
          </div>
          <div class="card col text-sm" style="background:var(--bg-forest-deep);">
            <div><strong>1.</strong> Open your deployed HTTPS MACHINAX link in <strong>Google Chrome</strong> on Android.</div>
            <div><strong>2.</strong> Tap the browser menu <strong>(⋮)</strong> in the top-right corner.</div>
            <div><strong>3.</strong> Select <strong>Add to Home screen</strong> → <strong>Install</strong> (or tap <strong>Install app</strong>).</div>
            <div><strong>4.</strong> Launch the <strong>MACHINAX</strong> icon from your Android home screen for fullscreen offline access.</div>
          </div>
          ${ui.deferredInstallPrompt ? `
            <button class="btn btn-primary btn-full" data-action="install-pwa">Install MACHINAX Now</button>
          ` : `
            <button class="btn btn-outline btn-full" data-action="close-modal">Got It</button>
          `}
        </div>
      </div>
    `;
  }
  if (ui.modal.type === "reject-wd") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card col">
          <div class="row-between">
            <div class="display-title">Reject Withdrawal</div>
            <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="text-xs text-sage">
            Funds held in pending balance will be returned immediately to the member's available balance with an audit log entry.
          </div>
          <form id="form-admin-reject-wd" data-id="${escapeHtml(ui.modal.id)}" class="col">
            <div class="field">
              <label for="reject-reason">Rejection Reason (min 4 chars)</label>
              <input id="reject-reason" name="reason" class="input" required minlength="4" placeholder="e.g. M-Pesa number mismatch" />
            </div>
            <button type="submit" class="btn btn-danger btn-full">Confirm Rejection &amp; Refund</button>
          </form>
        </div>
      </div>
    `;
  }
  if (ui.modal.type === "paid-wd") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card col">
          <div class="row-between">
            <div class="display-title">Mark M-Pesa Paid</div>
            <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="text-xs text-sage">
            Enter the M-Pesa transaction receipt code after sending the payout to the member.
          </div>
          <form id="form-admin-paid-wd" data-id="${escapeHtml(ui.modal.id)}" class="col">
            <div class="field">
              <label for="mpesa-payout-receipt">M-Pesa Receipt Code</label>
              <input id="mpesa-payout-receipt" name="receipt" class="input mono" style="text-transform:uppercase;" required minlength="5" placeholder="e.g. UCK8912XYZ" />
            </div>
            <button type="submit" class="btn btn-primary btn-full">Confirm Payout Completed</button>
          </form>
        </div>
      </div>
    `;
  }
  if (ui.modal.type === "approve-dep") {
    const dep = repository.state.deposits.find((d) => d.id === ui.modal.id);
    if (!dep) return "";
    const normCode = String(dep.mpesaReceiptNumber || "").trim().replace(/\s+/g, "").toUpperCase();
    const duplicateApproved = normCode
      ? repository.state.deposits.find(
          (d) =>
            d.id !== dep.id &&
            (d.status === "VERIFIED_CREDITED" || d.status === "APPROVED") &&
            String(d.mpesaReceiptNumber || "").trim().replace(/\s+/g, "").toUpperCase() === normCode
        )
      : null;
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card col">
          <div class="row-between">
            <div class="display-title">Verify &amp; Approve Deposit</div>
            <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="card col text-xs" style="background:var(--bg-forest-deep);padding:12px;">
            ${kvRowHtml("Member", `${dep.userName} (${dep.memberId || dep.userId})`)}
            ${kvRowHtml("Member Email", dep.userEmail || "N/A")}
            ${kvRowHtml("Sender Phone", dep.mpesaPhone)}
            ${kvRowHtml("M-Pesa Code", dep.mpesaReceiptNumber || dep.checkoutRequestId || "N/A", "text-neon")}
            ${kvRowHtml("Submitted Amount", formatKes(dep.amountKes), "text-neon")}
          </div>
          ${dep.mpesaSmsMessage ? `
            <div class="card text-xs" style="background:var(--bg-forest-deep);padding:10px;border-color:rgba(0,255,127,0.3);word-break:break-word;">
              <span class="mono text-neon fw-bold">Submitted M-Pesa SMS:</span><br/>
              ${escapeHtml(dep.mpesaSmsMessage)}
            </div>
          ` : ""}
          ${duplicateApproved ? `
            <div class="demo-banner">
              <span class="text-coral fw-bold">DUPLICATE</span>
              <span>M-Pesa code <strong class="mono">${escapeHtml(normCode)}</strong> has already been approved on deposit ${escapeHtml(duplicateApproved.id)}. Duplicate approval is blocked.</span>
            </div>
          ` : ""}
          <form id="form-admin-approve-dep" data-id="${escapeHtml(dep.id)}" class="col">
            <div class="field">
              <label for="dep-credit-amount">Amount to Credit to Wallet (KSh)</label>
              <input id="dep-credit-amount" name="creditAmountKes" type="number" min="10" step="0.01" class="input" required value="${dep.amountKes}" />
            </div>
            <div class="field">
              <label for="dep-approve-note">Admin Verification Note (optional)</label>
              <input id="dep-approve-note" name="note" class="input" placeholder="e.g. Confirmed in M-Pesa statement for 0748185616" />
            </div>
            <label class="row text-xs" style="align-items:flex-start;gap:8px;cursor:pointer;">
              <input type="checkbox" name="verified" required style="margin-top:2px;accent-color:#00FF7F;" />
              <span>I confirm I have verified M-Pesa transaction code <strong class="mono text-neon">${escapeHtml(dep.mpesaReceiptNumber || "N/A")}</strong> received on <strong>${MPESA_DEPOSIT_PHONE}</strong> before crediting this wallet once.</span>
            </label>
            <button type="submit" class="btn btn-primary btn-full" ${duplicateApproved ? "disabled" : ""}>Verify, Approve &amp; Credit Wallet</button>
          </form>
        </div>
      </div>
    `;
  }
  if (ui.modal.type === "reject-dep") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card col">
          <div class="row-between">
            <div class="display-title">Reject M-Pesa Deposit</div>
            <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="text-xs text-sage">
            Reject unverified or invalid M-Pesa confirmation codes without crediting the wallet. Rejection reason is permanently recorded in audit logs.
          </div>
          <form id="form-admin-reject-dep" data-id="${escapeHtml(ui.modal.id)}" class="col">
            <div class="field">
              <label for="dep-reject-reason">Rejection Reason (min 4 chars)</label>
              <input id="dep-reject-reason" name="reason" class="input" required minlength="4" placeholder="e.g. M-Pesa code not found on 0748185616" />
            </div>
            <button type="submit" class="btn btn-danger btn-full">Confirm Deposit Rejection</button>
          </form>
        </div>
      </div>
    `;
  }
  if (ui.modal.type === "fail-dep") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card col">
          <div class="row-between">
            <div class="display-title">Mark Deposit Failed</div>
            <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="text-xs text-sage">
            Mark this deposit as Failed (for example: reversed, expired, or unconfirmed M-Pesa transfer) without crediting the wallet.
          </div>
          <form id="form-admin-fail-dep" data-id="${escapeHtml(ui.modal.id)}" class="col">
            <div class="field">
              <label for="dep-fail-reason">Failure Reason (min 4 chars)</label>
              <input id="dep-fail-reason" name="reason" class="input" required minlength="4" placeholder="e.g. Transfer reversed or invalid M-Pesa code" />
            </div>
            <button type="submit" class="btn btn-danger btn-full">Confirm Mark Failed</button>
          </form>
        </div>
      </div>
    `;
  }
  if (ui.modal.type === "update-balance") {
    const member = repository.state.users.find((u) => u.id === ui.modal.id);
    if (!member) return "";
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card col">
          <div class="row-between">
            <div class="display-title">Update Member Balance</div>
            <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="text-xs text-sage">
            <strong>${escapeHtml(member.fullName)}</strong> (${escapeHtml(member.memberId)})<br/>
            Current Available Balance: <span class="mono text-neon fw-bold">${escapeHtml(formatKes(member.availableBalanceKes))}</span>
          </div>
          <form id="form-admin-modal-balance" data-id="${escapeHtml(member.id)}" class="col">
            <div class="field">
              <label for="modal-new-balance">New Available Balance (KSh)</label>
              <input id="modal-new-balance" name="newBalanceKes" type="number" min="0" step="0.01" class="input" required value="${member.availableBalanceKes}" />
            </div>
            <div class="field">
              <label for="modal-balance-reason">Reason / M-Pesa Reference</label>
              <input id="modal-balance-reason" name="reason" class="input" required minlength="4" placeholder="e.g. Confirmed M-Pesa deposit UCK8912XYZ" />
            </div>
            <button type="submit" class="btn btn-primary btn-full">Save Balance Update</button>
          </form>
        </div>
      </div>
    `;
  }
  if (ui.modal.type === "reject-kyc") {
    const member = repository.state.users.find((u) => u.id === ui.modal.id);
    if (!member) return "";
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card col">
          <div class="row-between">
            <div class="display-title">Reject Member KYC</div>
            <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="text-xs text-sage">
            <strong>${escapeHtml(member.fullName)}</strong> (${escapeHtml(member.memberId)})<br/>
            Submitted Ref: <span class="mono text-neon">${escapeHtml(member.kycDocumentRef || "Not submitted")}</span>
          </div>
          <form id="form-admin-reject-kyc" data-id="${escapeHtml(member.id)}" class="col">
            <div class="field">
              <label for="kyc-reject-reason">Rejection Reason (min 4 chars)</label>
              <input id="kyc-reject-reason" name="reason" class="input" required minlength="4" placeholder="e.g. National ID number does not match profile" />
            </div>
            <button type="submit" class="btn btn-danger btn-full">Confirm KYC Rejection</button>
          </form>
        </div>
      </div>
    `;
  }
  if (ui.modal.type === "edit-member") {
    const member = repository.state.users.find((u) => u.id === ui.modal.id);
    if (!member) return "";
    const currentAdmin = repository.getCurrentAdmin();
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card col">
          <div class="row-between">
            <div class="display-title">Edit Member Details</div>
            <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="text-xs text-sage">
            <strong>${escapeHtml(member.memberId)}</strong> • ${escapeHtml(member.email)}
          </div>
          <form id="form-admin-edit-member" data-id="${escapeHtml(member.id)}" class="col">
            <div class="field">
              <label for="edit-member-name">Full Name</label>
              <input id="edit-member-name" name="fullName" class="input" required minlength="3" value="${escapeHtml(member.fullName)}" />
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="edit-member-phone">Phone Number</label>
                <input id="edit-member-phone" name="phoneNumber" class="input" value="${escapeHtml(member.phoneNumber || "")}" placeholder="+2547..." />
              </div>
              <div class="field">
                <label for="edit-member-mpesa">M-Pesa Number</label>
                <input id="edit-member-mpesa" name="mpesaNumber" class="input" value="${escapeHtml(member.mpesaNumber || "")}" placeholder="+2547..." />
              </div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="edit-member-status">KYC Status</label>
                <select id="edit-member-status" name="verificationStatus" class="select">
                  ${["UNVERIFIED", "VERIFIED", "REJECTED"].map((st) => `
                    <option value="${st}" ${member.verificationStatus === st ? "selected" : ""}>${st}</option>
                  `).join("")}
                </select>
              </div>
              <div class="field">
                <label for="edit-member-kyc">KYC Document Ref</label>
                <input id="edit-member-kyc" name="kycDocumentRef" class="input mono" value="${escapeHtml(member.kycDocumentRef || "")}" placeholder="KE-DOC-..." />
              </div>
            </div>
            ${currentAdmin?.role === "super_admin" ? `
              <div class="field">
                <label for="edit-member-role">Account Role</label>
                <select id="edit-member-role" name="role" class="select">
                  ${ADMIN_ROLES.map((r) => `
                    <option value="${escapeHtml(r.id)}" ${member.role === r.id ? "selected" : ""}>${escapeHtml(r.label)}</option>
                  `).join("")}
                </select>
              </div>
            ` : ""}
            <label class="row text-xs" style="gap:8px;cursor:pointer;">
              <input type="checkbox" name="isSuspended" ${member.isSuspended ? "checked" : ""} style="accent-color:#FF5252;" />
              <span>Suspend Member Account</span>
            </label>
            <div class="field">
              <label for="edit-member-suspend-reason">Suspension Reason (if suspended)</label>
              <input id="edit-member-suspend-reason" name="suspensionReason" class="input" value="${escapeHtml(member.suspensionReason || "")}" placeholder="Optional compliance note" />
            </div>
            <button type="submit" class="btn btn-primary btn-full">Save Member Changes</button>
          </form>
        </div>
      </div>
    `;
  }
  return "";
}

function renderApp() {
  const root = document.getElementById("app");
  if (!root || !repository.state) return;

  const state = repository.state;
  const user = repository.getCurrentUser();
  const admin = repository.getCurrentAdmin();
  const canInstall = Boolean(ui.deferredInstallPrompt) && !ui.isStandalone;

  let activeRoute = ui.route;
  if (ui.recoveryMode) {
    activeRoute = "auth";
  } else if (!user && activeRoute !== "admin") {
    activeRoute = "auth";
  } else if (user && activeRoute === "auth") {
    activeRoute = admin ? "admin" : "home";
  }

  let contentHtml = "";
  switch (activeRoute) {
    case "auth":
      contentHtml = renderAuthScreen({
        authTab: ui.authTab,
        canInstall,
        supabaseConfigured: state.supabaseConfigured,
        emailNotice: ui.emailNotice,
        recoveryMode: ui.recoveryMode,
        recoverChannel: ui.recoverChannel,
        recoverTarget: ui.recoverTarget
      });
      break;
    case "home":
      contentHtml = renderHomeScreen({ state, user, canInstall, isStandalone: ui.isStandalone });
      break;
    case "machines":
      contentHtml = renderMarketplaceScreen({ state, category: ui.marketCategory, search: ui.marketSearch });
      break;
    case "machine-detail":
      contentHtml = renderMachineDetailScreen({ state, machineId: ui.selectedMachineId });
      break;
    case "purchase-confirm":
      contentHtml = renderPurchaseConfirmScreen({ state, user, machineId: ui.selectedMachineId });
      break;
    case "calculator":
      contentHtml = renderCalculatorScreen({
        state,
        calcPrice: ui.calcPrice,
        calcPayout: ui.calcPayout,
        calcDays: ui.calcDays
      });
      break;
    case "my-machines":
      contentHtml = renderMyMachinesScreen({ state, user, tab: ui.myMachinesTab });
      break;
    case "wallet":
      contentHtml = renderWalletScreen({ state, user });
      break;
    case "deposit":
      contentHtml = renderDepositScreen({ state, user });
      break;
    case "withdraw":
      contentHtml = renderWithdrawScreen({ state, user, idempotencyKey: ui.withdrawIdempotencyKey });
      break;
    case "profile":
      contentHtml = renderProfileScreen({ state, user, isStandalone: ui.isStandalone, canInstall });
      break;
    case "referrals":
      contentHtml = renderReferralsScreen({ state, user });
      break;
    case "notifications":
      contentHtml = renderNotificationsScreen({ state, user });
      break;
    case "support":
      contentHtml = renderSupportScreen({ state, user });
      break;
    case "verification":
      contentHtml = renderVerificationScreen({ user });
      break;
    case "security":
      contentHtml = renderSecurityScreen({ user });
      break;
    case "transactions":
      contentHtml = renderTransactionsScreen({ state, user, filter: ui.txFilter });
      break;
    case "legal":
      contentHtml = renderLegalScreen();
      break;
    case "admin":
      contentHtml = admin
        ? renderAdminDashboardScreen({
            state,
            admin,
            metrics: repository.getAdminMetrics(),
            adminTab: ui.adminTab,
            userSearch: ui.adminUserSearch,
            userStatusFilter: ui.adminUserStatusFilter,
            selectedMemberId: ui.adminSelectedMemberId,
            kycStatusFilter: ui.adminKycStatusFilter,
            kycSearch: ui.adminKycSearch,
            depositStatusFilter: ui.adminDepositStatusFilter,
            depositSearch: ui.adminDepositSearch,
            txSearch: ui.adminTxSearch,
            txMemberFilter: ui.adminTxMemberFilter,
            txStatusFilter: ui.adminTxStatusFilter,
            txDateFrom: ui.adminTxDateFrom,
            txDateTo: ui.adminTxDateTo,
            txMinAmount: ui.adminTxMinAmount,
            txMaxAmount: ui.adminTxMaxAmount
          })
        : renderAdminLoginScreen({
            user,
            supabaseConfigured: state.supabaseConfigured,
            adminOtpEmail: ui.adminOtpEmail,
            adminAuthNotice: ui.adminAuthNotice,
            adminAuthError: ui.adminAuthError
          });
      break;
    default:
      contentHtml = renderHomeScreen({ state, user, canInstall, isStandalone: ui.isStandalone });
      break;
  }

  const showPrimaryNav = Boolean(user) && !ui.recoveryMode && PRIMARY_ROUTES.has(activeRoute);
  const showQuickAdminBar = Boolean(admin) && !ui.recoveryMode && activeRoute !== "admin" && activeRoute !== "home";

  root.innerHTML = `
    <div class="app-layout">
      ${showPrimaryNav ? `
        <aside class="nav-rail" aria-label="Main navigation">
          <div class="row" style="padding:4px 8px 14px;">
            <img src="./icons/icon-96.png" alt="MACHINAX logo" style="width:36px;height:36px;border-radius:10px;border:1px solid rgba(0,255,127,0.45);" />
            <div>
              <div class="fw-bold" style="font-family:var(--font-display);">MACHINAX</div>
              <div class="text-xs text-neon">PWA Edition</div>
            </div>
          </div>
          ${navItemsHtml(activeRoute, "rail")}
          <div style="margin-top:auto;" class="col">
            <button class="rail-item" data-action="nav" data-route="calculator"><span>◩</span><span>Calculator</span></button>
            ${admin ? `<button class="rail-item" data-action="nav" data-route="admin"><span>⛨</span><span>Admin Desk</span></button>` : ""}
          </div>
        </aside>` : ""}
      <main class="main-viewport ${showPrimaryNav ? "" : "no-nav"}">
        ${showQuickAdminBar ? `
          <div style="background:rgba(0,255,127,0.1);border-bottom:1px solid rgba(0,255,127,0.28);padding:8px 16px;" class="row-between">
            <span class="mono text-xs text-neon fw-bold">ADMIN FULL ACCESS ACTIVE</span>
            <button class="btn btn-primary btn-sm" data-action="nav" data-route="admin">Return to Admin Portal</button>
          </div>
        ` : ""}
        ${contentHtml}
      </main>
    </div>
    ${showPrimaryNav ? `<nav class="bottom-nav" aria-label="Bottom navigation">${navItemsHtml(activeRoute, "bottom")}</nav>` : ""}
    ${renderModalHtml()}
  `;
}

function refreshCalculatorSummaryOnly() {
  const box = document.getElementById("calc-result-box");
  const daysLbl = document.getElementById("calc-days-label");
  if (daysLbl) daysLbl.textContent = `${ui.calcDays} Days`;
  if (!box) return;
  const b = calculateEarningsBreakdown(ui.calcPrice, ui.calcPayout, ui.calcDays);
  box.innerHTML = `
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
  `;
}

async function triggerPwaInstall() {
  if (!ui.deferredInstallPrompt) {
    ui.modal = { type: "install-guide" };
    renderApp();
    return;
  }
  ui.deferredInstallPrompt.prompt();
  const choice = await ui.deferredInstallPrompt.userChoice;
  if (choice && choice.outcome === "accepted") {
    showToast("MACHINAX installation started!");
  }
  ui.deferredInstallPrompt = null;
  ui.modal = null;
  renderApp();
}

function attachGlobalEvents() {
  document.addEventListener("click", async (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;

    try {
      switch (action) {
        case "nav":
          navigate(target.dataset.route);
          break;
        case "back":
          navigateBack();
          break;
        case "auth-tab":
          ui.authTab = target.dataset.tab;
          ui.emailNotice = "";
          ui.recoverTarget = "";
          renderApp();
          break;
        case "recover-channel":
          ui.recoverChannel = target.dataset.channel === "phone" ? "phone" : "email";
          ui.recoverTarget = "";
          renderApp();
          break;
        case "recover-reset-target":
          ui.recoverTarget = "";
          renderApp();
          break;
        case "admin-reset-otp":
          ui.adminOtpEmail = "";
          ui.adminAuthNotice = "";
          ui.adminAuthError = "";
          renderApp();
          break;
        case "admin-resend-otp": {
          const email = target.dataset.email || ui.adminOtpEmail;
          if (!email) break;
          ui.adminAuthError = "";
          target.disabled = true;
          try {
            const cleanEmail = await repository.sendAdminOtp(email);
            ui.adminOtpEmail = cleanEmail;
            ui.adminAuthNotice = `Verification link & code re-sent to ${cleanEmail}. Check Inbox and Spam, or tap "Sign In via Member Email & Password".`;
            showToast(`Admin verification email re-sent to ${cleanEmail}.`);
          } catch (otpErr) {
            ui.adminAuthError = otpErr?.message || "Unable to re-send Admin verification email.";
            ui.adminAuthNotice = "";
            showToast(ui.adminAuthError);
          } finally {
            target.disabled = false;
          }
          renderApp();
          break;
        }
        case "admin-go-member-login":
          ui.authTab = "login";
          ui.adminAuthError = "";
          ui.adminAuthNotice = "";
          navigate("auth");
          break;
        case "admin-switch-account":
          await repository.logoutMember();
          ui.history = [];
          ui.recoveryMode = false;
          ui.recoverTarget = "";
          ui.adminOtpEmail = "";
          ui.adminAuthNotice = "";
          ui.adminAuthError = "";
          ui.route = "admin";
          showToast("Signed out. Enter your Admin email or use Member Sign In.");
          renderApp();
          break;
        case "member-logout":
          await repository.logoutMember();
          ui.history = [];
          ui.recoveryMode = false;
          ui.recoverTarget = "";
          ui.adminOtpEmail = "";
          ui.adminAuthNotice = "";
          ui.adminAuthError = "";
          ui.route = "auth";
          showToast("Signed out safely.");
          renderApp();
          break;
        case "market-cat":
          ui.marketCategory = target.dataset.cat;
          renderApp();
          break;
        case "open-machine":
          ui.selectedMachineId = target.dataset.id;
          navigate("machine-detail");
          break;
        case "buy-machine":
          ui.selectedMachineId = target.dataset.id;
          navigate("purchase-confirm");
          break;
        case "calc-machine": {
          const m = repository.state.machines.find((item) => item.id === target.dataset.id);
          if (m) {
            ui.calcPrice = String(m.purchasePriceKes);
            ui.calcPayout = String(m.estimatedTotalPayoutKes);
            ui.calcDays = String(m.durationDays);
          }
          navigate("calculator");
          break;
        }
        case "calc-preset":
          ui.calcPrice = target.dataset.price;
          ui.calcPayout = target.dataset.payout;
          ui.calcDays = target.dataset.days;
          renderApp();
          break;
        case "mymachines-tab":
          ui.myMachinesTab = target.dataset.tab;
          renderApp();
          break;
        case "tx-filter":
          ui.txFilter = target.dataset.filter;
          renderApp();
          break;
        case "copy-mpesa-number": {
          try {
            await navigator.clipboard?.writeText(MPESA_DEPOSIT_PHONE);
            showToast(`Copied M-Pesa number: ${MPESA_DEPOSIT_PHONE}`);
          } catch {
            showToast(`Send M-Pesa to: ${MPESA_DEPOSIT_PHONE}`);
          }
          break;
        }
        case "copy-admin-link": {
          const adminUrl = getDirectAdminUrl();
          try {
            await navigator.clipboard?.writeText(adminUrl);
            showToast(`Copied Direct Admin Link: ${adminUrl}`);
          } catch {
            showToast(`Direct Admin Link: ${adminUrl}`);
          }
          break;
        }
        case "share-admin-link": {
          const adminUrl = getDirectAdminUrl();
          if (navigator.share) {
            await navigator.share({
              title: "MACHINAX Admin Portal",
              text: "Direct link to the MACHINAX Admin Dashboard:",
              url: adminUrl
            });
          } else {
            await navigator.clipboard?.writeText(adminUrl);
            showToast(`Copied Direct Admin Link: ${adminUrl}`);
          }
          break;
        }
        case "copy-ref": {
          const link = `${window.location.origin}${window.location.pathname}?ref=${encodeURIComponent(target.dataset.code)}`;
          await navigator.clipboard?.writeText(link);
          showToast(`Copied referral link (${target.dataset.code})`);
          break;
        }
        case "share-ref": {
          const link = `${window.location.origin}${window.location.pathname}?ref=${encodeURIComponent(target.dataset.code)}`;
          if (navigator.share) {
            await navigator.share({
              title: "MACHINAX Kenya Machine Revenue Platform",
              text: `Join MACHINAX with my referral code ${target.dataset.code}:`,
              url: link
            });
          } else {
            await navigator.clipboard?.writeText(link);
            showToast(`Copied invite link: ${link}`);
          }
          break;
        }
        case "mark-notifs-read": {
          const user = repository.getCurrentUser();
          if (user) {
            await repository.markAllNotificationsRead(user.id);
            showToast("All notifications marked as read.");
          }
          break;
        }
        case "install-pwa":
          await triggerPwaInstall();
          break;
        case "open-install-guide":
          ui.modal = { type: "install-guide" };
          renderApp();
          break;
        case "close-modal":
          if (target.classList.contains("modal-backdrop") && event.target !== target) return;
          ui.modal = null;
          renderApp();
          break;
        case "admin-tab":
          ui.adminTab = target.dataset.tab;
          if (ui.adminTab !== "members") {
            ui.adminSelectedMemberId = "";
          }
          renderApp();
          break;
        case "admin-user-status":
          ui.adminUserStatusFilter = target.dataset.status || "ALL";
          renderApp();
          break;
        case "admin-kyc-status":
          ui.adminKycStatusFilter = target.dataset.status || "ALL";
          renderApp();
          break;
        case "admin-open-member":
          ui.adminTab = "members";
          ui.adminSelectedMemberId = target.dataset.id || "";
          window.scrollTo({ top: 0, behavior: "instant" });
          renderApp();
          break;
        case "admin-close-member":
          ui.adminSelectedMemberId = "";
          renderApp();
          break;
        case "admin-dep-status":
          ui.adminDepositStatusFilter = target.dataset.status || "ALL";
          renderApp();
          break;
        case "admin-clear-tx-filters":
          ui.adminTxSearch = "";
          ui.adminTxMemberFilter = "ALL";
          ui.adminTxStatusFilter = "ALL";
          ui.adminTxDateFrom = "";
          ui.adminTxDateTo = "";
          ui.adminTxMinAmount = "";
          ui.adminTxMaxAmount = "";
          renderApp();
          break;
        case "sync-now":
          await repository.syncNow();
          showToast("Synced latest status.");
          break;
        case "admin-run-distribution": {
          const msg = await repository.runVerifiedDistributionCycle();
          showToast(msg);
          break;
        }
        case "admin-open-approve-dep":
          ui.modal = { type: "approve-dep", id: target.dataset.id };
          renderApp();
          break;
        case "admin-open-reject-dep":
          ui.modal = { type: "reject-dep", id: target.dataset.id };
          renderApp();
          break;
        case "admin-open-fail-dep":
          ui.modal = { type: "fail-dep", id: target.dataset.id };
          renderApp();
          break;
        case "admin-open-update-balance":
          ui.modal = { type: "update-balance", id: target.dataset.id };
          renderApp();
          break;
        case "admin-open-edit-member":
          ui.modal = { type: "edit-member", id: target.dataset.id };
          renderApp();
          break;
        case "admin-toggle-announcement": {
          const makeActive = target.dataset.active === "1";
          await repository.toggleAnnouncementActive(target.dataset.id, makeActive);
          showToast(makeActive ? "Announcement activated." : "Announcement paused.");
          break;
        }
        case "admin-approve-wd":
          await repository.approveWithdrawal(target.dataset.id);
          showToast("Withdrawal approved for M-Pesa payout queue.");
          break;
        case "admin-open-reject-wd":
          ui.modal = { type: "reject-wd", id: target.dataset.id };
          renderApp();
          break;
        case "admin-open-paid-wd":
          ui.modal = { type: "paid-wd", id: target.dataset.id };
          renderApp();
          break;
        case "admin-approve-kyc":
        case "admin-verify-user":
          await repository.adminReviewKyc(target.dataset.id, "VERIFIED");
          showToast("Member approved and verified.");
          break;
        case "admin-open-reject-kyc":
          ui.modal = { type: "reject-kyc", id: target.dataset.id };
          renderApp();
          break;
        case "admin-toggle-suspend": {
          const suspend = target.dataset.suspend === "1";
          await repository.toggleUserSuspension(target.dataset.id, suspend, suspend ? "Compliance hold" : "");
          showToast(suspend ? "Member account suspended." : "Member account reactivated.");
          break;
        }
      }
    } catch (err) {
      showToast(err?.message || "Action failed.");
    }
  });

  document.addEventListener("submit", async (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    event.preventDefault();
    const data = new FormData(form);
    const user = repository.getCurrentUser();
    const admin = repository.getCurrentAdmin();

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      if (form.id === "form-login" || form.id === "form-admin-verify-otp") {
        submitBtn.textContent = "Signing in...";
      } else if (form.id === "form-register") {
        submitBtn.textContent = "Creating account...";
      } else if (form.id === "form-recover" || form.id === "form-recover-phone" || form.id === "form-admin-send-otp") {
        submitBtn.textContent = "Sending OTP...";
      } else if (form.id === "form-verify-reset-otp") {
        submitBtn.textContent = "Resetting password...";
      }
    }

    try {
      if (form.id === "form-login") {
        await repository.loginUser(data.get("email"), data.get("password"));
        ui.emailNotice = "";
        const loggedAdmin = repository.getCurrentAdmin();
        ui.route = loggedAdmin ? "admin" : "home";
        window.history.replaceState({ route: ui.route }, "", `#${ui.route}`);
        showToast(loggedAdmin ? "Signed in to MACHINAX Admin Portal." : "Welcome back to MACHINAX.");
        renderApp();
      } else if (form.id === "form-register") {
        const result = await repository.registerUser({
          fullName: data.get("fullName"),
          phone: data.get("phone"),
          email: data.get("email"),
          password: data.get("password"),
          referralCode: data.get("referralCode")
        });
        if (result.needsEmailConfirmation) {
          ui.authTab = "login";
          ui.emailNotice = `Verification link sent to ${data.get("email")}. Confirm your email, then sign in.`;
          showToast("Confirmation email sent.");
          renderApp();
        } else {
          ui.route = repository.getCurrentAdmin() ? "admin" : "home";
          showToast("Member account created!");
          renderApp();
        }
      } else if (form.id === "form-recover") {
        const cleanEmail = await repository.sendPasswordResetOtpByEmail(data.get("email"));
        ui.recoverChannel = "email";
        ui.recoverTarget = cleanEmail;
        ui.emailNotice = `Password reset OTP & link sent to ${cleanEmail}.`;
        showToast("Password reset OTP sent to email.");
        renderApp();
      } else if (form.id === "form-recover-phone") {
        const normalizedPhone = await repository.sendPasswordResetOtpByPhone(data.get("phone"));
        ui.recoverChannel = "phone";
        ui.recoverTarget = normalizedPhone;
        ui.emailNotice = `SMS OTP sent to ${normalizedPhone}. Enter the code below to set a new password.`;
        showToast("SMS OTP sent to your phone.");
        renderApp();
      } else if (form.id === "form-verify-reset-otp") {
        await repository.verifyResetOtpAndChangePassword({
          channel: data.get("channel"),
          target: data.get("target"),
          token: data.get("token"),
          newPassword: data.get("newPassword")
        });
        ui.recoverTarget = "";
        ui.recoveryMode = false;
        ui.emailNotice = "";
        ui.route = repository.getCurrentAdmin() ? "admin" : "home";
        showToast("Password reset successful! Signed in.");
        renderApp();
      } else if (form.id === "form-complete-recovery") {
        await repository.completePasswordRecovery(data.get("newPassword"));
        ui.recoveryMode = false;
        ui.route = repository.getCurrentAdmin() ? "admin" : "home";
        showToast("Password updated successfully.");
        renderApp();
      } else if (form.id === "form-confirm-purchase") {
        await repository.purchaseMachine(form.dataset.machineId);
        ui.route = "my-machines";
        ui.myMachinesTab = "active";
        showToast("Machine contract activated!");
        renderApp();
      } else if (form.id === "form-manual-deposit") {
        const rawInput = data.get("mpesaCode");
        const code = await repository.submitManualDeposit({
          amountKes: data.get("amount"),
          phone: data.get("phone"),
          mpesaCode: rawInput,
          smsMessage: rawInput
        });
        showToast(`M-Pesa code ${code} detected as PENDING. Wallet updates once admin approves.`);
        renderApp();
      } else if (form.id === "form-withdraw") {
        await repository.requestWithdrawal(
          data.get("amount"),
          data.get("phone"),
          data.get("idempotencyKey")
        );
        ui.withdrawIdempotencyKey = generateId("IDEMP");
        showToast("Withdrawal queued for Tuesday/Friday review.");
      } else if (form.id === "form-update-mpesa") {
        await repository.updateMpesaNumber(user.id, data.get("mpesaPhone"));
        showToast("Registered M-Pesa number updated.");
      } else if (form.id === "form-verify-kyc") {
        await repository.submitVerification(user.id, data.get("docRef"));
        showToast("KYC reference submitted for compliance review.");
      } else if (form.id === "form-change-password") {
        await repository.changePassword(data.get("currentPassword"), data.get("newPassword"));
        form.reset();
        showToast("Password updated.");
      } else if (form.id === "form-support-ticket") {
        await repository.submitSupportTicket(user.id, data.get("subject"), data.get("category"), data.get("message"));
        form.reset();
        showToast("Support ticket submitted.");
      } else if (form.id === "form-admin-send-otp") {
        ui.adminAuthError = "";
        const cleanEmail = await repository.sendAdminOtp(data.get("email"));
        ui.adminOtpEmail = cleanEmail;
        ui.adminAuthNotice = `Sign-in link & verification code sent to ${cleanEmail}. If your Supabase template sends a link without a 6-digit code, tap the link in your email or sign in on the Member tab.`;
        showToast(`Admin sign-in link & code sent to ${cleanEmail}.`);
        renderApp();
      } else if (form.id === "form-admin-verify-otp") {
        ui.adminAuthError = "";
        await repository.verifyAdminOtp(data.get("email"), data.get("token"));
        ui.adminOtpEmail = "";
        ui.adminAuthNotice = "";
        ui.route = "admin";
        showToast("Signed in directly to Admin Console.");
        renderApp();
      } else if (form.id === "form-admin-config") {
        await repository.updatePlatformConfig({
          minWithdrawalKes: Number(data.get("minWithdrawalKes")),
          maxPlatformDailyWithdrawalKes: Number(data.get("maxPlatformDailyWithdrawalKes")),
          withdrawalDayOne: String(data.get("withdrawalDayOne")).trim(),
          withdrawalDayTwo: String(data.get("withdrawalDayTwo")).trim(),
          verifiedBusinessRevenueKes: Number(data.get("verifiedBusinessRevenueKes")),
          operatingExpensesKes: Number(data.get("operatingExpensesKes")),
          marketingBudgetKes: Number(data.get("marketingBudgetKes")),
          referralBonusKes: Number(data.get("referralBonusKes"))
        });
        showToast("Platform configuration saved.");
      } else if (form.id === "form-admin-assign-role") {
        await repository.assignUserRole(data.get("targetUserId"), data.get("role"));
        showToast("User role updated securely.");
      } else if (form.id === "form-admin-announcement") {
        await repository.publishAnnouncement(admin, data.get("title"), data.get("body"));
        form.reset();
        showToast("Announcement published.");
      } else if (form.dataset.form === "admin-machine") {
        await repository.updateMachinePackage(form.dataset.id, {
          name: data.get("name"),
          description: data.get("description"),
          priceKes: Number(data.get("priceKes")),
          durationDays: Number(data.get("durationDays")),
          estimatedPayoutKes: Number(data.get("estimatedPayoutKes")),
          availableUnits: Number(data.get("availableUnits")),
          isActive: data.get("isActive") === "on"
        });
        showToast("Machine package updated.");
      } else if (form.dataset.form === "admin-reply-ticket") {
        await repository.replySupportTicket(form.dataset.id, data.get("reply"), true);
        showToast("Ticket replied and resolved.");
      } else if (form.id === "form-admin-approve-dep") {
        const newBal = await repository.approveDeposit(form.dataset.id, {
          creditAmountKes: data.get("creditAmountKes"),
          note: data.get("note"),
          verified: data.get("verified") === "on"
        });
        ui.modal = null;
        showToast(`Deposit approved! Member balance updated to ${formatKes(newBal)}.`);
        renderApp();
      } else if (form.id === "form-admin-reject-dep") {
        await repository.rejectDeposit(form.dataset.id, data.get("reason"));
        ui.modal = null;
        showToast("M-Pesa deposit rejected and logged.");
        renderApp();
      } else if (form.id === "form-admin-fail-dep") {
        await repository.markDepositFailed(form.dataset.id, data.get("reason"));
        ui.modal = null;
        showToast("M-Pesa deposit marked as Failed.");
        renderApp();
      } else if (form.id === "form-admin-update-balance") {
        const updatedBal = await repository.adminUpdateUserBalance({
          targetUserId: data.get("targetUserId"),
          newBalanceKes: data.get("newBalanceKes"),
          reason: data.get("reason")
        });
        form.reset();
        showToast(`Member balance updated to ${formatKes(updatedBal)}.`);
      } else if (form.id === "form-admin-modal-balance") {
        const updatedBal = await repository.adminUpdateUserBalance({
          targetUserId: form.dataset.id,
          newBalanceKes: data.get("newBalanceKes"),
          reason: data.get("reason")
        });
        ui.modal = null;
        showToast(`Member balance updated to ${formatKes(updatedBal)}.`);
        renderApp();
      } else if (form.id === "form-admin-reject-wd") {
        await repository.rejectWithdrawal(form.dataset.id, data.get("reason"));
        ui.modal = null;
        showToast("Withdrawal rejected and refunded.");
        renderApp();
      } else if (form.id === "form-admin-paid-wd") {
        await repository.markWithdrawalPaid(form.dataset.id, data.get("receipt"));
        ui.modal = null;
        showToast("Withdrawal marked PAID with M-Pesa receipt.");
        renderApp();
      } else if (form.id === "form-admin-reject-kyc") {
        await repository.adminReviewKyc(form.dataset.id, "REJECTED", data.get("reason"));
        ui.modal = null;
        showToast("Member KYC rejected and logged in audit history.");
        renderApp();
      } else if (form.id === "form-admin-edit-member") {
        await repository.adminUpdateMemberProfile({
          targetUserId: form.dataset.id,
          fullName: data.get("fullName"),
          phoneNumber: data.get("phoneNumber"),
          mpesaNumber: data.get("mpesaNumber"),
          verificationStatus: data.get("verificationStatus"),
          kycDocumentRef: data.get("kycDocumentRef"),
          isSuspended: data.get("isSuspended") === "on",
          suspensionReason: data.get("suspensionReason"),
          role: data.get("role") || null
        });
        ui.modal = null;
        showToast("Member details updated.");
        renderApp();
      }
    } catch (err) {
      const errMsg = err?.message || "Operation failed.";
      if (form.id === "form-admin-send-otp" || form.id === "form-admin-verify-otp") {
        ui.adminAuthError = errMsg;
        ui.adminAuthNotice = "";
        renderApp();
      }
      showToast(errMsg);
    } finally {
      if (submitBtn && submitBtn.isConnected) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });

  const rerenderKeepFocus = (id, pos = null) => {
    renderApp();
    const next = document.getElementById(id);
    if (next) {
      next.focus();
      if (pos !== null && typeof next.setSelectionRange === "function") {
        try {
          next.setSelectionRange(pos, pos);
        } catch {
          // Date and number inputs do not support setSelectionRange.
        }
      }
    }
  };

  document.addEventListener("input", (event) => {
    const el = event.target;
    if (el instanceof HTMLTextAreaElement && el.id === "dep-code") {
      const parsed = parseMpesaInput(el.value);
      const preview = document.getElementById("dep-sms-preview");
      if (preview) {
        if (parsed.mpesaCode && parsed.extractedAmountKes >= 10) {
          preview.innerHTML = `Detected Code: <strong class="mono text-neon">${escapeHtml(parsed.mpesaCode)}</strong> • Amount: <strong class="mono text-neon">${escapeHtml(formatKes(parsed.extractedAmountKes))}</strong> • Status: <strong class="text-amber">PENDING</strong>`;
        } else if (parsed.mpesaCode) {
          preview.innerHTML = `Detected M-Pesa Code: <strong class="mono text-neon">${escapeHtml(parsed.mpesaCode)}</strong> • Status: <strong class="text-amber">PENDING</strong>`;
        } else {
          preview.textContent = "Paste your Safaricom SMS or code to detect it as Pending for admin approval.";
        }
      }
      const amountInput = document.getElementById("dep-amount");
      if (amountInput instanceof HTMLInputElement && parsed.extractedAmountKes >= 10 && (!amountInput.value || amountInput.dataset.autoFilled === "1")) {
        amountInput.value = String(parsed.extractedAmountKes);
        amountInput.dataset.autoFilled = "1";
      }
      return;
    }
    if (!(el instanceof HTMLInputElement)) return;
    if (el.id === "dep-amount") {
      delete el.dataset.autoFilled;
      return;
    }
    if (el.id === "market-search") {
      ui.marketSearch = el.value;
      rerenderKeepFocus("market-search", el.selectionStart);
    } else if (el.id === "admin-user-search") {
      ui.adminUserSearch = el.value;
      rerenderKeepFocus("admin-user-search", el.selectionStart);
    } else if (el.id === "admin-kyc-search") {
      ui.adminKycSearch = el.value;
      rerenderKeepFocus("admin-kyc-search", el.selectionStart);
    } else if (el.id === "admin-deposit-search") {
      ui.adminDepositSearch = el.value;
      rerenderKeepFocus("admin-deposit-search", el.selectionStart);
    } else if (el.id === "admin-tx-search") {
      ui.adminTxSearch = el.value;
      rerenderKeepFocus("admin-tx-search", el.selectionStart);
    } else if (el.id === "admin-tx-min-amount") {
      ui.adminTxMinAmount = el.value;
      rerenderKeepFocus("admin-tx-min-amount", el.selectionStart);
    } else if (el.id === "admin-tx-max-amount") {
      ui.adminTxMaxAmount = el.value;
      rerenderKeepFocus("admin-tx-max-amount", el.selectionStart);
    } else if (el.id === "calc-price") {
      ui.calcPrice = el.value;
      refreshCalculatorSummaryOnly();
    } else if (el.id === "calc-payout") {
      ui.calcPayout = el.value;
      refreshCalculatorSummaryOnly();
    } else if (el.id === "calc-days") {
      ui.calcDays = el.value;
      refreshCalculatorSummaryOnly();
    }
  });

  document.addEventListener("change", (event) => {
    const el = event.target;
    if (el instanceof HTMLSelectElement) {
      if (el.id === "admin-tx-member") {
        ui.adminTxMemberFilter = el.value;
        rerenderKeepFocus("admin-tx-member");
      } else if (el.id === "admin-tx-status") {
        ui.adminTxStatusFilter = el.value;
        rerenderKeepFocus("admin-tx-status");
      }
    } else if (el instanceof HTMLInputElement) {
      if (el.id === "admin-tx-date-from") {
        ui.adminTxDateFrom = el.value;
        rerenderKeepFocus("admin-tx-date-from");
      } else if (el.id === "admin-tx-date-to") {
        ui.adminTxDateTo = el.value;
        rerenderKeepFocus("admin-tx-date-to");
      }
    }
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    ui.deferredInstallPrompt = event;
    renderApp();
  });

  window.addEventListener("appinstalled", () => {
    ui.deferredInstallPrompt = null;
    ui.isStandalone = true;
    showToast("MACHINAX installed on your device!");
    renderApp();
  });

  window.addEventListener("hashchange", () => {
    const h = window.location.hash.replace("#", "");
    if (PRIMARY_ROUTES.has(h) || h === "calculator" || h === "admin") {
      ui.route = h;
      renderApp();
    }
  });
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController && !reloading) {
        reloading = true;
        window.location.reload();
      }
    });

    const reg = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
    reg.update().catch(() => {});
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          worker.postMessage({ type: "SKIP_WAITING" });
        }
      });
    });
  } catch (err) {
    console.warn("Service worker registration skipped:", err);
  }
}

function cleanAuthCallbackUrl(targetRoute) {
  repository.clearAuthCallbackMeta();
  if (typeof window === "undefined" || !window.history?.replaceState) return;
  const search = new URLSearchParams(window.location.search || "");
  for (const key of ["code", "token_hash", "type", "auth_portal", "portal", "error", "error_code", "error_description"]) {
    search.delete(key);
  }
  const qs = search.toString();
  const nextHash = PRIMARY_ROUTES.has(targetRoute) || targetRoute === "admin" || targetRoute === "calculator"
    ? `#${targetRoute}`
    : "";
  const cleanUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${nextHash}`;
  window.history.replaceState({ route: targetRoute }, "", cleanUrl);
}

let pendingBackgroundRender = false;

const LIVE_SEARCH_IDS = new Set([
  "market-search",
  "admin-user-search",
  "admin-kyc-search",
  "admin-deposit-search",
  "admin-tx-search",
  "admin-tx-min-amount",
  "admin-tx-max-amount",
  "admin-tx-member",
  "admin-tx-status",
  "admin-tx-date-from",
  "admin-tx-date-to",
  "calc-days"
]);

function isEditingNonSearchForm() {
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement)) {
    return false;
  }
  if (active.id && LIVE_SEARCH_IDS.has(active.id)) return false;
  return Boolean(active.closest("form, .modal-card"));
}

async function bootstrap() {
  attachGlobalEvents();
  document.addEventListener("focusout", () => {
    setTimeout(() => {
      if (pendingBackgroundRender && !isEditingNonSearchForm()) {
        pendingBackgroundRender = false;
        renderApp();
      }
    }, 80);
  });

  repository.onPasswordRecovery(() => {
    ui.recoveryMode = true;
    renderApp();
  });
  repository.subscribe(() => {
    if (isEditingNonSearchForm()) {
      pendingBackgroundRender = true;
      return;
    }
    pendingBackgroundRender = false;
    renderApp();
  });
  repository.onLiveUpdate((payload) => {
    if (!payload) return;
    if (payload.type === "DEPOSIT_APPROVED") {
      showToast(`M-Pesa code ${payload.deposit?.mpesaReceiptNumber || ""} approved! Balance updated to ${formatKes(payload.newBalanceKes)}.`);
    } else if (payload.type === "DEPOSIT_FINALIZED_UNCREDITED") {
      showToast(`Deposit ${payload.deposit?.mpesaReceiptNumber || ""} marked ${payload.deposit?.status || "updated"}.`);
    } else if (payload.type === "BALANCE_UPDATED") {
      showToast(`Wallet balance updated to ${formatKes(payload.newBalanceKes)}.`);
    }
  });
  repository.onAuthChange(({ event, user, admin, callbackMeta, authError }) => {
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "USER_UPDATED") {
      const nextRoute = resolvePostAuthRoute({
        user,
        admin,
        currentRoute: ui.route,
        explicitHash: "",
        hasAuthCallback: Boolean(callbackMeta?.hasCallback),
        authEvent: event,
        recoveryMode: ui.recoveryMode,
        isInitialLaunch: false
      });
      if (nextRoute !== ui.route) {
        ui.route = nextRoute;
      }
      if (user && callbackMeta?.hasCallback) {
        cleanAuthCallbackUrl(ui.route);
        if (event === "SIGNED_IN") {
          showToast(admin ? "Signed in to MACHINAX Admin Portal." : "Signed in to MACHINAX.");
        }
      }
      if (authError && !user) {
        ui.emailNotice = authError;
      }
      renderApp();
    } else if (event === "SIGNED_OUT") {
      if (ui.route !== "admin") {
        ui.route = "auth";
      }
      renderApp();
    }
  });

  try {
    await repository.init();
  } catch (err) {
    console.error("Bootstrap initialization failed:", err);
  }

  const params = new URLSearchParams(window.location.search);
  const portalParam = params.get("portal") || params.get("auth_portal") || "";
  const rawHash = window.location.hash.replace(/^#/, "");
  const explicitHash = PRIMARY_ROUTES.has(rawHash) || rawHash === "calculator" || rawHash === "admin"
    ? rawHash
    : portalParam === "admin"
      ? "admin"
      : "";
  const user = repository.getCurrentUser();
  const admin = repository.getCurrentAdmin();
  const callbackMeta = repository.lastAuthCallbackMeta;

  ui.route = resolvePostAuthRoute({
    user,
    admin,
    currentRoute: explicitHash || ui.route,
    explicitHash,
    hasAuthCallback: Boolean(callbackMeta?.hasCallback),
    authEvent: user && callbackMeta?.hasCallback ? "SIGNED_IN" : "",
    recoveryMode: ui.recoveryMode,
    isInitialLaunch: true
  });

  if (callbackMeta?.hasCallback && user) {
    cleanAuthCallbackUrl(ui.route);
  }
  if (repository.lastAuthError && !user) {
    ui.emailNotice = repository.lastAuthError;
    showToast(repository.lastAuthError);
  }

  const refParam = params.get("ref");
  if (refParam && !user) {
    ui.authTab = "register";
  }

  renderApp();
  if (refParam) {
    const regRef = document.getElementById("reg-ref");
    if (regRef) regRef.value = refParam;
  }

  window.addEventListener("focus", () => {
    if (repository.getCurrentUser()) {
      repository.syncNow();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && repository.getCurrentUser()) {
      repository.syncNow();
    }
  });
  setInterval(() => {
    if (!document.hidden && repository.getCurrentUser()) {
      repository.syncNow();
    }
  }, 12000);

  registerServiceWorker();
}

bootstrap();

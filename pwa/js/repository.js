import { getLastSupabaseError, getSupabaseClient, loadSupabaseConfig } from "./supabase-client.js";
import { initialMachines, initialPlatformConfig } from "./seed.js";
import {
  isValidEmail,
  normalizeKenyanPhone,
  parseMpesaInput
} from "./security.js";

const ADMIN_ROLE_SET = new Set(["super_admin", "finance_admin", "operations_admin"]);

function mapConfigRow(row) {
  if (!row) return initialPlatformConfig();
  return {
    id: row.id ?? 1,
    paymentGatewayConfigured: Boolean(row.payment_gateway_configured),
    minWithdrawalKes: Number(row.min_withdrawal_kes ?? 250),
    maxPlatformDailyWithdrawalKes: Number(row.max_platform_daily_withdrawal_kes ?? 350000),
    withdrawalDayOne: row.withdrawal_day_one || "Tuesday",
    withdrawalDayTwo: row.withdrawal_day_two || "Friday",
    marketingBudgetKes: Number(row.marketing_budget_kes ?? 500000),
    marketingBudgetSpentKes: Number(row.marketing_budget_spent_kes ?? 0),
    referralBonusKes: Number(row.referral_bonus_kes ?? 150),
    verifiedBusinessRevenueKes: Number(row.verified_business_revenue_kes ?? 0),
    operatingExpensesKes: Number(row.operating_expenses_kes ?? 0)
  };
}

function mapMachineRow(row) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    purchasePriceKes: Number(row.purchase_price_kes),
    durationDays: Number(row.duration_days),
    estimatedTotalPayoutKes: Number(row.estimated_total_payout_kes),
    projectedDailyDistributionKes: Number(row.projected_daily_distribution_kes),
    description: row.description,
    revenueSourceSummary: row.revenue_source_summary,
    contractTerms: row.contract_terms,
    availableUnits: Number(row.available_units),
    totalSoldUnits: Number(row.total_sold_units ?? 0),
    visualType: row.visual_type,
    tierImageKey: row.tier_image_key,
    isActive: Boolean(row.is_active)
  };
}

function mapUserRow(profile, wallet) {
  if (!profile) return null;
  const w = wallet || profile;
  const fallbackId = String(profile.id || "").slice(0, 8).toUpperCase();
  const safeEmail = String(profile.email || "");
  return {
    id: profile.id,
    memberId: profile.member_id || (fallbackId ? `MX-${fallbackId}` : "MX-MEMBER"),
    fullName: profile.full_name || (safeEmail ? safeEmail.split("@")[0] : "") || "MACHINAX Member",
    phoneNumber: profile.phone_number || "",
    email: safeEmail,
    role: String(profile.role || "member").trim().toLowerCase() || "member",
    verificationStatus: String(profile.verification_status || "UNVERIFIED").trim().toUpperCase() || "UNVERIFIED",
    kycDocumentRef: profile.kyc_document_ref || "",
    kycRejectionReason: profile.kyc_rejection_reason || "",
    kycReviewedAt: profile.kyc_reviewed_at ? new Date(profile.kyc_reviewed_at).getTime() : null,
    kycReviewedByName: profile.kyc_reviewed_by_name || "",
    mpesaNumber: profile.mpesa_number || profile.phone_number || "",
    availableBalanceKes: Number(w?.available_balance_kes ?? 0),
    pendingBalanceKes: Number(w?.pending_balance_kes ?? 0),
    verifiedDepositsKes: Number(w?.verified_deposits_kes ?? 0),
    totalDistributionsKes: Number(w?.total_distributions_kes ?? 0),
    totalWithdrawalsKes: Number(w?.total_withdrawals_kes ?? 0),
    totalInvestedKes: Number(w?.total_invested_kes ?? 0),
    referralBonusEarnedKes: Number(w?.referral_bonus_earned_kes ?? 0),
    referralCode: profile.referral_code || "",
    referredByCode: profile.referred_by_code || null,
    isSuspended: Boolean(profile.is_suspended),
    suspensionReason: profile.suspension_reason || "",
    createdAt: profile.created_at ? new Date(profile.created_at).getTime() : Date.now()
  };
}

function mapContractRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    machineId: row.machine_id,
    machineName: row.machine_name,
    category: row.category,
    visualType: row.visual_type,
    purchasePriceKes: Number(row.purchase_price_kes),
    durationDays: Number(row.duration_days),
    estimatedTotalPayoutKes: Number(row.estimated_total_payout_kes),
    projectedDailyDistributionKes: Number(row.projected_daily_distribution_kes),
    actualDistributedKes: Number(row.actual_distributed_kes ?? 0),
    daysPaid: Number(row.days_paid ?? 0),
    contractReference: row.contract_reference,
    isCompleted: Boolean(row.is_completed),
    purchasedAt: new Date(row.purchased_at).getTime(),
    completedAt: row.completed_at ? new Date(row.completed_at).getTime() : null
  };
}

function mapTxRow(row, userMap) {
  const member = userMap?.get(row.user_id);
  return {
    id: row.id,
    userId: row.user_id,
    depositId: row.deposit_id || null,
    memberId: member?.memberId || "",
    userName: member?.fullName || "Member",
    userPhone: member?.phoneNumber || "",
    userEmail: member?.email || "",
    type: row.type,
    amountKes: Number(row.amount_kes),
    balanceAfterKes: Number(row.balance_after_kes),
    status: row.status,
    referenceCode: row.reference_code,
    description: row.description,
    immutableHash: row.immutable_hash,
    createdAt: new Date(row.created_at).getTime()
  };
}

function mapDepositRow(row, userMap) {
  const member = userMap?.get(row.user_id);
  const verifier = row.verified_by ? userMap?.get(row.verified_by) : null;
  return {
    id: row.id,
    userId: row.user_id,
    memberId: member?.memberId || "",
    userName: member?.fullName || "Member",
    userPhone: member?.phoneNumber || row.mpesa_phone || "",
    userEmail: member?.email || "",
    mpesaPhone: row.mpesa_phone,
    amountKes: Number(row.amount_kes),
    checkoutRequestId: row.checkout_request_id || "",
    merchantRequestId: row.merchant_request_id || "",
    mpesaReceiptNumber: row.mpesa_receipt_number || "",
    mpesaSmsMessage: row.mpesa_sms_message || "",
    status: row.status,
    failureReason: row.failure_reason || "",
    adminNote: row.admin_note || "",
    createdAt: new Date(row.created_at).getTime(),
    verifiedAt: row.verified_at ? new Date(row.verified_at).getTime() : null,
    verifiedBy: row.verified_by || null,
    verifiedByName: row.verified_by_name || verifier?.fullName || verifier?.email || ""
  };
}

function mapWithdrawalRow(row, userMap) {
  return {
    id: row.id,
    userId: row.user_id,
    userName: userMap?.get(row.user_id)?.fullName || "Member",
    mpesaPhone: row.mpesa_phone,
    amountKes: Number(row.amount_kes),
    status: row.status,
    idempotencyKey: row.idempotency_key,
    scheduledWindow: row.scheduled_window,
    adminNote: row.admin_note || "",
    rejectionReason: row.rejection_reason || "",
    mpesaB2cReceipt: row.mpesa_b2c_receipt || "",
    requestedAt: new Date(row.requested_at).getTime(),
    processedAt: row.processed_at ? new Date(row.processed_at).getTime() : null
  };
}

function mapReferralRow(row, userMap) {
  const referred = userMap?.get(row.referred_user_id);
  return {
    id: row.id,
    referrerUserId: row.referrer_user_id,
    referredUserId: row.referred_user_id,
    referredMemberName: referred?.fullName || "Registered Member",
    referredMemberId: referred?.memberId || row.referred_user_id.slice(0, 8),
    referralCode: row.referral_code,
    bonusAmountKes: Number(row.bonus_amount_kes ?? 0),
    budgetSource: row.budget_source,
    status: row.status,
    createdAt: new Date(row.created_at).getTime()
  };
}

function mapNotificationRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    message: row.message,
    category: row.category,
    isRead: Boolean(row.is_read),
    createdAt: new Date(row.created_at).getTime()
  };
}

function mapTicketRow(row, userMap) {
  return {
    id: row.id,
    userId: row.user_id,
    userName: userMap?.get(row.user_id)?.fullName || "Member",
    subject: row.subject,
    category: row.category,
    message: row.message,
    status: row.status,
    adminReply: row.admin_reply || "",
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime()
  };
}

function mapAnnouncementRow(row) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    severity: row.severity || "NOTICE",
    isActive: Boolean(row.is_active),
    createdByAdmin: row.created_by_name,
    createdAt: new Date(row.created_at).getTime()
  };
}

function mapAuditRow(row) {
  return {
    id: row.id,
    actorId: row.actor_id,
    actorRole: row.actor_role,
    actorName: row.actor_name || "",
    actorEmail: row.actor_email || "",
    action: row.action,
    targetEntity: row.target_entity,
    details: row.details,
    metadata: row.metadata || {},
    checksum: row.checksum,
    createdAt: new Date(row.created_at).getTime()
  };
}

function createEmptyState(supabaseConfigured = false) {
  return {
    supabaseConfigured,
    adminLoadError: "",
    platformConfig: initialPlatformConfig(),
    machines: initialMachines(),
    currentUser: null,
    users: [],
    userMachines: [],
    transactions: [],
    deposits: [],
    withdrawals: [],
    referrals: [],
    notifications: [],
    supportTickets: [],
    announcements: [],
    auditLogs: []
  };
}

function assertOk(result, fallbackMessage) {
  if (result?.error) {
    throw new Error(result.error.message || fallbackMessage);
  }
  return result?.data;
}

function inspectAuthCallbackInUrl() {
  if (typeof window === "undefined") {
    return { hasCallback: false, authPortal: "", errorMessage: "", code: "", tokenHash: "", type: "", accessToken: "", refreshToken: "" };
  }
  const search = new URLSearchParams(window.location.search || "");
  const rawHash = String(window.location.hash || "").replace(/^#/, "");
  const hashParams = rawHash.includes("=") ? new URLSearchParams(rawHash) : new URLSearchParams();

  const authPortal =
    search.get("auth_portal") ||
    (search.get("portal") === "admin" ? "admin" : "") ||
    (rawHash === "admin" ? "admin" : "");
  const code = search.get("code") || "";
  const tokenHash = search.get("token_hash") || "";
  const type = search.get("type") || hashParams.get("type") || "";
  const accessToken = hashParams.get("access_token") || "";
  const refreshToken = hashParams.get("refresh_token") || "";
  const errMsg =
    search.get("error_description") ||
    hashParams.get("error_description") ||
    search.get("error") ||
    hashParams.get("error") ||
    "";

  return {
    hasCallback: Boolean(code || tokenHash || accessToken || authPortal || errMsg),
    authPortal,
    errorMessage: errMsg,
    code,
    tokenHash,
    type,
    accessToken,
    refreshToken
  };
}

export class MachinaxSupabaseRepository {
  constructor() {
    this.state = createEmptyState(false);
    this.listeners = new Set();
    this.authListeners = new Set();
    this.liveListeners = new Set();
    this.client = null;
    this.authUnsubscribe = null;
    this.realtimeChannel = null;
    this.realtimeKey = "";
    this.realtimeTimer = null;
    this.onPasswordRecoveryCallback = null;
    this.lastAuthError = "";
    this.lastAuthCallbackMeta = inspectAuthCallbackInUrl();
    this.refreshSeq = 0;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onAuthChange(fn) {
    this.authListeners.add(fn);
    return () => this.authListeners.delete(fn);
  }

  onLiveUpdate(fn) {
    this.liveListeners.add(fn);
    return () => this.liveListeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn(this.state);
  }

  notifyLive(payload) {
    for (const fn of this.liveListeners) fn(payload);
  }

  notifyAuth(event) {
    for (const fn of this.authListeners) {
      fn({
        event,
        user: this.getCurrentUser(),
        admin: this.getCurrentAdmin(),
        callbackMeta: this.lastAuthCallbackMeta,
        authError: this.lastAuthError
      });
    }
  }

  setClientForTesting(client, configured = true) {
    this.client = client;
    this.state.supabaseConfigured = configured;
  }

  onPasswordRecovery(cb) {
    this.onPasswordRecoveryCallback = cb;
  }

  clearAuthCallbackMeta() {
    if (this.lastAuthCallbackMeta) {
      this.lastAuthCallbackMeta = { ...this.lastAuthCallbackMeta, hasCallback: false, authPortal: "" };
    }
  }

  async init({ forceReload = false } = {}) {
    this.lastAuthCallbackMeta = inspectAuthCallbackInUrl();
    if (this.lastAuthCallbackMeta.errorMessage) {
      this.lastAuthError = this.lastAuthCallbackMeta.errorMessage;
    }

    if (!this.client || forceReload) {
      const cfg = await loadSupabaseConfig({ forceReload });
      if (cfg.isConfigured) {
        try {
          this.client = await getSupabaseClient({ forceReload });
        } catch (err) {
          console.error("Failed to initialize Supabase client:", err);
          this.client = null;
        }
      }
      this.state.supabaseConfigured = Boolean(cfg.isConfigured && this.client);
    }

    if (this.client && !this.authUnsubscribe) {
      const { data } = this.client.auth.onAuthStateChange(async (event, session) => {
        if (event === "PASSWORD_RECOVERY" && this.onPasswordRecoveryCallback) {
          this.onPasswordRecoveryCallback();
        }
        await this.refresh(session?.user || null);
        this.notifyAuth(event);
      });
      this.authUnsubscribe = () => data?.subscription?.unsubscribe();
    }

    if (this.client) {
      await this.processAuthCallbackIfNeeded();
    }

    await this.refresh();
    return this.state;
  }

  async processAuthCallbackIfNeeded() {
    const meta = this.lastAuthCallbackMeta;
    if (!this.client || !meta || !meta.hasCallback || meta.errorMessage) return;

    try {
      if (meta.tokenHash && meta.type && typeof this.client.auth.verifyOtp === "function") {
        const res = await this.client.auth.verifyOtp({
          token_hash: meta.tokenHash,
          type: meta.type
        });
        if (res?.error) {
          this.lastAuthError = res.error.message || "Magic link verification failed.";
        }
        return;
      }

      const sessionRes = await this.client.auth.getSession();
      if (sessionRes?.data?.session?.user) return;

      if (meta.accessToken && meta.refreshToken && typeof this.client.auth.setSession === "function") {
        const setRes = await this.client.auth.setSession({
          access_token: meta.accessToken,
          refresh_token: meta.refreshToken
        });
        if (setRes?.error) {
          this.lastAuthError = setRes.error.message || "Unable to establish session from sign-in link.";
        }
        return;
      }

      if (meta.code && typeof this.client.auth.exchangeCodeForSession === "function") {
        const exRes = await this.client.auth.exchangeCodeForSession(meta.code);
        if (exRes?.error) {
          this.lastAuthError = exRes.error.message || "Unable to complete sign-in link exchange.";
        }
      }
    } catch (err) {
      this.lastAuthError = err?.message || "Failed to complete authentication link.";
      console.warn("Auth callback processing warning:", err);
    }
  }

  getCurrentUser() {
    return this.state.currentUser;
  }

  getCurrentAdmin() {
    const u = this.state.currentUser;
    if (!u || u.isSuspended || !ADMIN_ROLE_SET.has(u.role)) return null;
    return u;
  }

  async refresh(knownSessionUser = undefined) {
    const seq = ++this.refreshSeq;
    if (!this.client) {
      this.state = createEmptyState(false);
      this.notify();
      return this.state;
    }

    const next = createEmptyState(true);
    const [cfgRes, machinesRes] = await Promise.all([
      this.client.from("platform_config").select("*").eq("id", 1).maybeSingle(),
      this.client.from("machines").select("*").order("purchase_price_kes", { ascending: true })
    ]);

    if (!cfgRes.error && cfgRes.data) {
      next.platformConfig = mapConfigRow(cfgRes.data);
    }
    if (!machinesRes.error && Array.isArray(machinesRes.data) && machinesRes.data.length > 0) {
      next.machines = machinesRes.data.map(mapMachineRow);
    }

    let sessionUser = knownSessionUser;
    if (sessionUser === undefined) {
      const sessionRes = await this.client.auth.getSession();
      sessionUser = sessionRes?.data?.session?.user || null;
    }
    if (!sessionUser) {
      this.stopRealtimeSync();
      this.state = next;
      this.notify();
      return this.state;
    }

    const [myProfileRes, myWalletRes] = await Promise.all([
      this.client.from("profiles").select("*").eq("id", sessionUser.id).maybeSingle(),
      this.client.from("wallets").select("*").eq("user_id", sessionUser.id).maybeSingle()
    ]);

    if (myProfileRes?.error) {
      this.lastAuthError = myProfileRes.error.message || "Unable to load member role from Supabase profiles.";
      console.error("Profile role lookup failed:", myProfileRes.error);
      this.state = next;
      this.notify();
      return this.state;
    }

    const currentUser = mapUserRow(myProfileRes.data, myWalletRes.data);
    if (!currentUser) {
      this.lastAuthError = "Signed-in account has no profile record in public.profiles yet.";
      this.state = next;
      this.notify();
      return this.state;
    }

    if (currentUser.isSuspended) {
      this.lastAuthError = currentUser.suspensionReason
        ? `Account suspended: ${currentUser.suspensionReason}`
        : "Your account is currently suspended.";
      await this.client.auth.signOut();
      this.state = next;
      this.notify();
      return this.state;
    }

    this.lastAuthError = "";
    next.currentUser = currentUser;
    const isAdmin = ADMIN_ROLE_SET.has(currentUser.role);

    if (isAdmin) {
      const rpcMembersPromise = typeof this.client.rpc === "function"
        ? Promise.resolve(this.client.rpc("admin_list_members")).catch((err) => ({ data: null, error: err }))
        : Promise.resolve({ data: null, error: null });

      const [
        rpcMembersRes,
        allProfilesRes,
        allWalletsRes,
        umRes,
        txRes,
        depRes,
        wdRes,
        refRes,
        notifRes,
        supRes,
        annRes,
        audRes
      ] = await Promise.all([
        rpcMembersPromise,
        this.client.from("profiles").select("*").order("created_at", { ascending: false }),
        this.client.from("wallets").select("*"),
        this.client.from("user_machines").select("*").order("purchased_at", { ascending: false }).limit(1000),
        this.client.from("transactions").select("*").order("created_at", { ascending: false }).limit(1000),
        this.client.from("deposits").select("*").order("created_at", { ascending: false }).limit(500),
        this.client.from("withdrawals").select("*").order("requested_at", { ascending: false }).limit(500),
        this.client.from("referrals").select("*").order("created_at", { ascending: false }),
        this.client.from("notifications").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }),
        this.client.from("support_tickets").select("*").order("created_at", { ascending: false }),
        this.client.from("announcements").select("*").order("created_at", { ascending: false }),
        this.client.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(300)
      ]);

      const walletMap = new Map((allWalletsRes.data || []).map((w) => [w.user_id, w]));
      const directUsers = (allProfilesRes.data || []).map((p) => mapUserRow(p, walletMap.get(p.id))).filter(Boolean);
      const rpcUsers = Array.isArray(rpcMembersRes?.data)
        ? rpcMembersRes.data.map((row) => mapUserRow(row, walletMap.get(row.id) || row)).filter(Boolean)
        : [];

      const mergedById = new Map();
      for (const u of rpcUsers) mergedById.set(u.id, u);
      for (const u of directUsers) {
        if (!mergedById.has(u.id)) {
          mergedById.set(u.id, u);
        } else if (walletMap.has(u.id)) {
          mergedById.set(u.id, u);
        }
      }
      if (!mergedById.has(currentUser.id)) {
        mergedById.set(currentUser.id, currentUser);
      }

      next.users = [...mergedById.values()].sort((a, b) => b.createdAt - a.createdAt);
      if (allProfilesRes?.error && rpcUsers.length === 0) {
        next.adminLoadError = allProfilesRes.error.message || "Unable to load full member directory from Supabase.";
      } else if (allWalletsRes?.error && rpcUsers.length === 0) {
        next.adminLoadError = allWalletsRes.error.message || "Unable to load member wallet balances from Supabase.";
      }
      const userMap = new Map(next.users.map((u) => [u.id, u]));

      next.userMachines = (umRes.data || []).map(mapContractRow);
      next.transactions = (txRes.data || []).map((t) => mapTxRow(t, userMap));
      next.deposits = (depRes.data || []).map((d) => mapDepositRow(d, userMap));
      next.withdrawals = (wdRes.data || []).map((w) => mapWithdrawalRow(w, userMap));
      next.referrals = (refRes.data || []).map((r) => mapReferralRow(r, userMap));
      next.notifications = (notifRes.data || []).map(mapNotificationRow);
      next.supportTickets = (supRes.data || []).map((t) => mapTicketRow(t, userMap));
      next.announcements = (annRes.data || []).map(mapAnnouncementRow);
      next.auditLogs = (audRes.data || []).map(mapAuditRow);
    } else {
      const [umRes, txRes, depRes, wdRes, refRes, notifRes, supRes, annRes] = await Promise.all([
        this.client.from("user_machines").select("*").eq("user_id", currentUser.id).order("purchased_at", { ascending: false }),
        this.client.from("transactions").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }).limit(100),
        this.client.from("deposits").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }),
        this.client.from("withdrawals").select("*").eq("user_id", currentUser.id).order("requested_at", { ascending: false }),
        this.client.from("referrals").select("*").eq("referrer_user_id", currentUser.id).order("created_at", { ascending: false }),
        this.client.from("notifications").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }),
        this.client.from("support_tickets").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }),
        this.client.from("announcements").select("*").eq("is_active", true).order("created_at", { ascending: false })
      ]);

      next.users = [currentUser];
      const userMap = new Map([[currentUser.id, currentUser]]);
      next.userMachines = (umRes.data || []).map(mapContractRow);
      next.transactions = (txRes.data || []).map((t) => mapTxRow(t, userMap));
      next.deposits = (depRes.data || []).map((d) => mapDepositRow(d, userMap));
      next.withdrawals = (wdRes.data || []).map((w) => mapWithdrawalRow(w, userMap));
      next.referrals = (refRes.data || []).map((r) => mapReferralRow(r, userMap));
      next.notifications = (notifRes.data || []).map(mapNotificationRow);
      next.supportTickets = (supRes.data || []).map((t) => mapTicketRow(t, userMap));
      next.announcements = (annRes.data || []).map(mapAnnouncementRow);
    }

    if (seq !== this.refreshSeq) return this.state;

    const prevUser = this.state.currentUser;
    const prevDepositsById = new Map((this.state.deposits || []).map((d) => [d.id, d]));

    this.state = next;
    this.startRealtimeSync(currentUser.id, isAdmin);

    if (prevUser && prevUser.id === currentUser.id) {
      for (const dep of next.deposits) {
        if (dep.userId !== currentUser.id) continue;
        const oldDep = prevDepositsById.get(dep.id);
        const wasPending = oldDep && ["PENDING_CONFIRMATION", "STK_PUSH_SENT", "CALLBACK_RECEIVED", "PENDING"].includes(oldDep.status);
        if (wasPending && (dep.status === "VERIFIED_CREDITED" || dep.status === "APPROVED")) {
          this.notifyLive({
            type: "DEPOSIT_APPROVED",
            deposit: dep,
            newBalanceKes: currentUser.availableBalanceKes
          });
        } else if (wasPending && (dep.status === "REJECTED" || dep.status === "FAILED")) {
          this.notifyLive({
            type: "DEPOSIT_FINALIZED_UNCREDITED",
            deposit: dep
          });
        }
      }
      if (currentUser.availableBalanceKes > prevUser.availableBalanceKes && !isAdmin) {
        const alreadyEmitted = next.deposits.some((dep) => {
          const oldDep = prevDepositsById.get(dep.id);
          return dep.userId === currentUser.id && oldDep && oldDep.status !== dep.status && (dep.status === "VERIFIED_CREDITED" || dep.status === "APPROVED");
        });
        if (!alreadyEmitted) {
          this.notifyLive({
            type: "BALANCE_UPDATED",
            newBalanceKes: currentUser.availableBalanceKes
          });
        }
      }
    }

    this.notify();
    return this.state;
  }

  scheduleRealtimeRefresh() {
    if (this.realtimeTimer) clearTimeout(this.realtimeTimer);
    this.realtimeTimer = setTimeout(() => {
      this.realtimeTimer = null;
      this.refresh().catch((err) => console.warn("Realtime refresh error:", err));
    }, 150);
  }

  startRealtimeSync(userId, isAdmin) {
    if (!this.client || typeof this.client.channel !== "function" || !userId) return;
    const key = `${userId}:${isAdmin ? "admin" : "member"}`;
    if (this.realtimeChannel && this.realtimeKey === key) return;

    this.stopRealtimeSync();
    this.realtimeKey = key;

    const channel = this.client.channel(`machinax-live-${userId}`);
    const onChange = () => this.scheduleRealtimeRefresh();

    if (isAdmin) {
      for (const table of ["deposits", "wallets", "transactions", "profiles", "withdrawals", "user_machines", "notifications", "support_tickets", "announcements", "machines", "platform_config"]) {
        channel.on("postgres_changes", { event: "*", schema: "public", table }, onChange);
      }
    } else {
      channel.on("postgres_changes", { event: "*", schema: "public", table: "deposits", filter: `user_id=eq.${userId}` }, onChange);
      channel.on("postgres_changes", { event: "*", schema: "public", table: "wallets", filter: `user_id=eq.${userId}` }, onChange);
      channel.on("postgres_changes", { event: "*", schema: "public", table: "transactions", filter: `user_id=eq.${userId}` }, onChange);
      channel.on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, onChange);
      channel.on("postgres_changes", { event: "*", schema: "public", table: "withdrawals", filter: `user_id=eq.${userId}` }, onChange);
      channel.on("postgres_changes", { event: "*", schema: "public", table: "user_machines", filter: `user_id=eq.${userId}` }, onChange);
      channel.on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, onChange);
      channel.on("postgres_changes", { event: "*", schema: "public", table: "support_tickets", filter: `user_id=eq.${userId}` }, onChange);
      channel.on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, onChange);
    }

    channel.subscribe();
    this.realtimeChannel = channel;
  }

  stopRealtimeSync() {
    if (this.realtimeTimer) {
      clearTimeout(this.realtimeTimer);
      this.realtimeTimer = null;
    }
    if (this.realtimeChannel && this.client && typeof this.client.removeChannel === "function") {
      try {
        this.client.removeChannel(this.realtimeChannel);
      } catch {
        // Ignore cleanup errors during teardown.
      }
    }
    this.realtimeChannel = null;
    this.realtimeKey = "";
  }

  async syncNow() {
    if (!this.client) return this.state;
    try {
      const sessionRes = await this.client.auth.getSession();
      const user = sessionRes?.data?.session?.user || null;
      if (user) {
        return await this.refresh(user);
      }
    } catch (err) {
      console.warn("Live sync warning:", err);
    }
    return this.state;
  }

  requireClient() {
    if (!this.client || !this.state.supabaseConfigured) {
      const detail = getLastSupabaseError();
      throw new Error(detail || "Supabase is not configured yet. Add your Project URL and Publishable Key to pwa/config.json.");
    }
    return this.client;
  }

  async ensureClient() {
    if (!this.client || !this.state.supabaseConfigured) {
      await this.init({ forceReload: true });
    }
    return this.requireClient();
  }

  async registerUser({ fullName, phone, email, password, referralCode }) {
    const client = await this.ensureClient();
    const trimmedName = String(fullName || "").trim();
    if (trimmedName.length < 3) throw new Error("Enter your full legal name (at least 3 characters).");
    const normalizedPhone = normalizeKenyanPhone(phone);
    if (!normalizedPhone) throw new Error("Enter a valid Kenyan phone number (07XX or +2547XX).");
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) throw new Error("Enter a valid email address.");
    if (String(password || "").length < 8) throw new Error("Password must be at least 8 characters long.");

    const cleanRef = String(referralCode || "").trim().toUpperCase();
    const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : undefined;
    const res = await client.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: trimmedName,
          phone_number: normalizedPhone,
          referral_code: cleanRef || null
        }
      }
    });
    const data = assertOk(res, "Registration failed.");
    await this.refresh();
    return {
      user: data.user,
      needsEmailConfirmation: !data.session
    };
  }

  async loginUser(email, password) {
    const client = await this.ensureClient();
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail) || !password) {
      throw new Error("Enter your registered email address and password.");
    }
    const res = await client.auth.signInWithPassword({ email: cleanEmail, password });
    assertOk(res, "Invalid email or password.");
    await this.refresh();
    if (!this.state.currentUser) {
      throw new Error("Account is suspended or profile unavailable.");
    }
    return this.state.currentUser;
  }

  async loginAdmin(email, password) {
    const user = await this.loginUser(email, password);
    if (!ADMIN_ROLE_SET.has(user.role)) {
      await this.client?.auth.signOut().catch(() => {});
      await this.refresh();
      throw new Error("Access denied: this account does not hold an Admin role. Assign roles in Supabase SQL Editor.");
    }
    return user;
  }

  async sendAdminOtp(email) {
    const client = await this.ensureClient();
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      throw new Error("Enter a valid registered Admin email address.");
    }
    const baseRedirectUrl = typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}`
      : undefined;
    let res = await client.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: baseRedirectUrl
      }
    });
    if (res?.error && /redirect/i.test(String(res.error.message || ""))) {
      res = await client.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: false
        }
      });
    }
    if (res?.error) {
      const msg = String(res.error.message || "");
      if (/signups not allowed/i.test(msg)) {
        throw new Error("This email is not registered yet. Register on the Member tab first, then assign an admin role in Supabase SQL Editor.");
      }
      if (/rate limit|429|seconds|too many/i.test(msg)) {
        throw new Error("Supabase email limit reached (default mailer allows 2 emails/hour). Wait briefly, or use Member Sign In with your email & password to open the Admin Dashboard immediately.");
      }
      if (/error sending|smtp|mailer/i.test(msg)) {
        throw new Error("Supabase could not deliver the OTP email. Check your Supabase Auth Email/SMTP settings, or sign in via Member Sign In with your email & password.");
      }
      throw new Error(msg || "Unable to send Admin sign-in code.");
    }
    return cleanEmail;
  }

  async verifyAdminOtp(email, token) {
    const client = await this.ensureClient();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanToken = String(token || "").trim().replace(/[\s-]+/g, "");
    if (!isValidEmail(cleanEmail)) {
      throw new Error("Enter your Admin email address.");
    }
    if (cleanToken.length < 6) {
      throw new Error("Enter the 6-digit verification code sent to your email.");
    }
    const res = await client.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: "email"
    });
    assertOk(res, "Invalid or expired OTP code.");
    await this.refresh();
    const user = this.state.currentUser;
    if (!user) {
      throw new Error("Account is suspended or profile unavailable.");
    }
    if (!ADMIN_ROLE_SET.has(user.role)) {
      await client.auth.signOut().catch(() => {});
      await this.refresh();
      throw new Error("Access denied: this account does not hold an Admin role. Assign roles in Supabase SQL Editor.");
    }
    return user;
  }

  async sendPasswordResetOtpByEmail(email) {
    const client = await this.ensureClient();
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) throw new Error("Enter your registered email address.");
    const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : undefined;
    const res = await client.auth.resetPasswordForEmail(cleanEmail, { redirectTo: redirectUrl });
    assertOk(res, "Unable to send password reset OTP email.");
    return cleanEmail;
  }

  async sendPasswordResetOtpByPhone(phone) {
    const client = await this.ensureClient();
    const normalizedPhone = normalizeKenyanPhone(phone);
    if (!normalizedPhone) {
      throw new Error("Enter a valid Kenyan phone number (07XX or +2547XX).");
    }
    const res = await client.auth.signInWithOtp({
      phone: normalizedPhone,
      options: {
        shouldCreateUser: false
      }
    });
    assertOk(res, "Unable to send SMS OTP. Confirm Phone/SMS provider is configured in Supabase Auth.");
    return normalizedPhone;
  }

  async verifyResetOtpAndChangePassword({ channel, target, token, newPassword }) {
    const client = await this.ensureClient();
    const cleanToken = String(token || "").trim();
    if (cleanToken.length < 6) {
      throw new Error("Enter the 6-digit OTP code.");
    }
    if (String(newPassword || "").length < 8) {
      throw new Error("New password must be at least 8 characters.");
    }

    if (channel === "phone") {
      const normalizedPhone = normalizeKenyanPhone(target);
      if (!normalizedPhone) {
        throw new Error("Enter a valid Kenyan phone number (07XX or +2547XX).");
      }
      const verifyRes = await client.auth.verifyOtp({
        phone: normalizedPhone,
        token: cleanToken,
        type: "sms"
      });
      assertOk(verifyRes, "Invalid or expired SMS OTP code.");
    } else {
      const cleanEmail = String(target || "").trim().toLowerCase();
      if (!isValidEmail(cleanEmail)) {
        throw new Error("Enter your registered email address.");
      }
      const verifyRes = await client.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: "recovery"
      });
      assertOk(verifyRes, "Invalid or expired email recovery OTP code.");
    }

    const updateRes = await client.auth.updateUser({ password: newPassword });
    assertOk(updateRes, "OTP verified, but password update failed.");
    await this.refresh();
    return this.state.currentUser;
  }

  async recoverPassword(email) {
    return this.sendPasswordResetOtpByEmail(email);
  }

  async completePasswordRecovery(newPassword) {
    const client = this.requireClient();
    if (String(newPassword || "").length < 8) {
      throw new Error("New password must be at least 8 characters.");
    }
    const res = await client.auth.updateUser({ password: newPassword });
    assertOk(res, "Failed to update password.");
    await this.refresh();
  }

  async changePassword(currentPassword, newPassword) {
    const client = this.requireClient();
    const user = this.getCurrentUser();
    if (!user) throw new Error("Sign in first.");
    if (!currentPassword || String(newPassword || "").length < 8) {
      throw new Error("Provide current password and a new password (min 8 characters).");
    }
    const verifyRes = await client.auth.signInWithPassword({
      email: user.email,
      password: currentPassword
    });
    assertOk(verifyRes, "Current password is incorrect.");
    const res = await client.auth.updateUser({ password: newPassword });
    assertOk(res, "Unable to update password.");
  }

  async logoutMember() {
    const client = this.requireClient();
    const res = await client.auth.signOut();
    assertOk(res, "Logout failed.");
    await this.refresh();
  }

  async updateMpesaNumber(userId, rawPhone) {
    const client = this.requireClient();
    const normalized = normalizeKenyanPhone(rawPhone);
    if (!normalized) throw new Error("Enter a valid Kenyan M-Pesa phone number (07XX or 01XX).");
    const res = await client.from("profiles").update({ mpesa_number: normalized }).eq("id", userId);
    assertOk(res, "Failed to update M-Pesa number.");
    await this.refresh();
  }

  async submitVerification(userId, docRef) {
    const client = this.requireClient();
    const trimmed = String(docRef || "").trim();
    if (trimmed.length < 4) throw new Error("Enter a valid Kenyan National ID or Passport reference.");
    const patch = {
      kyc_document_ref: `KE-DOC-${trimmed.slice(0, 8)}`,
      kyc_rejection_reason: "",
      verification_status: "UNVERIFIED"
    };
    const res = await client
      .from("profiles")
      .update(patch)
      .eq("id", userId);
    assertOk(res, "Failed to submit KYC reference.");
    await this.refresh();
  }

  async purchaseMachine(machineId) {
    const client = this.requireClient();
    const res = await client.rpc("purchase_machine", { p_machine_id: machineId });
    assertOk(res, "Unable to purchase machine package.");
    await this.refresh();
  }

  async submitManualDeposit({ amountKes, phone, mpesaCode, smsMessage = "" }) {
    const client = await this.ensureClient();
    const parsed = parseMpesaInput(mpesaCode);
    const effectiveAmount = Number(amountKes) >= 10 ? Number(amountKes) : Number(parsed.extractedAmountKes || 0);
    if (!Number.isFinite(effectiveAmount) || effectiveAmount < 10) {
      throw new Error("Enter a valid deposit amount (minimum KSh 10).");
    }
    const normalizedPhone = normalizeKenyanPhone(phone);
    if (!normalizedPhone) {
      throw new Error("Enter a valid Kenyan M-Pesa phone number (07XX or +2547XX).");
    }
    const cleanCode = parsed.mpesaCode;
    if (!/^[A-Z0-9]{6,20}$/.test(cleanCode)) {
      throw new Error("Paste a valid M-Pesa confirmation code or full Safaricom M-Pesa SMS message (e.g. UCK8912XYZ Confirmed. Ksh500...).");
    }
    const finalSms = String(smsMessage || parsed.rawMessage || "").trim().slice(0, 500);

    let res = await client.rpc("submit_manual_deposit", {
      p_amount: effectiveAmount,
      p_phone: normalizedPhone,
      p_mpesa_code: cleanCode,
      p_sms_message: finalSms
    });
    if (res?.error && /p_sms_message|schema cache|could not find the function/i.test(String(res.error.message || ""))) {
      res = await client.rpc("submit_manual_deposit", {
        p_amount: effectiveAmount,
        p_phone: normalizedPhone,
        p_mpesa_code: cleanCode
      });
    }
    assertOk(res, "Unable to submit M-Pesa deposit code.");
    await this.refresh();
    return cleanCode;
  }

  async requestWithdrawal(amountKes, rawPhone, idempotencyKey) {
    const client = await this.ensureClient();
    const phone = normalizeKenyanPhone(rawPhone);
    if (!phone) throw new Error("Enter a valid Kenyan M-Pesa number.");
    const res = await client.rpc("request_withdrawal", {
      p_amount: Number(amountKes),
      p_phone: phone,
      p_idempotency_key: idempotencyKey
    });
    assertOk(res, "Unable to submit withdrawal request.");
    await this.refresh();
  }

  async markAllNotificationsRead(userId) {
    const client = this.requireClient();
    const res = await client.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
    assertOk(res, "Unable to mark notifications read.");
    await this.refresh();
  }

  async submitSupportTicket(userId, subject, category, message) {
    const client = this.requireClient();
    if (String(subject || "").trim().length < 3 || String(message || "").trim().length < 8) {
      throw new Error("Enter a clear subject and description (min 8 characters).");
    }
    const res = await client.from("support_tickets").insert({
      user_id: userId,
      subject: String(subject).trim(),
      category: String(category || "General").trim(),
      message: String(message).trim()
    });
    assertOk(res, "Failed to submit support ticket.");
    await this.refresh();
  }

  // Admin Operations (Verified via PostgreSQL RLS & SECURITY DEFINER RPCs)
  async assignUserRole(targetUserId, role) {
    const client = this.requireClient();
    const res = await client.rpc("admin_set_user_role", {
      p_target_user_id: targetUserId,
      p_new_role: role
    });
    assertOk(res, "Role update failed.");
    await this.refresh();
  }

  async approveDeposit(depositId, { creditAmountKes = null, note = "", verified = false } = {}) {
    const client = await this.ensureClient();
    if (verified !== true) {
      throw new Error("Transaction verification confirmation is required before approving a deposit.");
    }
    const targetDep = this.state.deposits.find((d) => d.id === depositId);
    if (targetDep) {
      const st = targetDep.status;
      if (st === "VERIFIED_CREDITED" || st === "APPROVED") {
        throw new Error("This deposit has already been approved and credited.");
      }
      if (st === "REJECTED" || st === "FAILED") {
        throw new Error(`Finalized (${st}) deposits cannot be approved.`);
      }
      const normCode = String(targetDep.mpesaReceiptNumber || "").trim().replace(/\s+/g, "").toUpperCase();
      if (normCode) {
        const duplicate = this.state.deposits.find(
          (d) =>
            d.id !== depositId &&
            (d.status === "VERIFIED_CREDITED" || d.status === "APPROVED") &&
            String(d.mpesaReceiptNumber || "").trim().replace(/\s+/g, "").toUpperCase() === normCode
        );
        if (duplicate) {
          throw new Error(`Duplicate M-Pesa transaction code ${normCode} has already been approved.`);
        }
      }
    }

    const res = await client.rpc("admin_approve_deposit", {
      p_deposit_id: depositId,
      p_credit_amount: creditAmountKes !== null && creditAmountKes !== "" ? Number(creditAmountKes) : null,
      p_note: String(note || "").trim(),
      p_verified: true
    });
    const newBalance = assertOk(res, "Unable to approve M-Pesa deposit.");
    await this.refresh();
    return Number(newBalance ?? 0);
  }

  async rejectDeposit(depositId, reason) {
    const client = await this.ensureClient();
    const cleanReason = String(reason || "").trim();
    if (cleanReason.length < 4) {
      throw new Error("Provide a rejection reason (at least 4 characters).");
    }
    const res = await client.rpc("admin_reject_deposit", {
      p_deposit_id: depositId,
      p_reason: cleanReason
    });
    assertOk(res, "Unable to reject M-Pesa deposit.");
    await this.refresh();
  }

  async markDepositFailed(depositId, reason) {
    const client = await this.ensureClient();
    const cleanReason = String(reason || "").trim();
    if (cleanReason.length < 4) {
      throw new Error("Provide a failure reason (at least 4 characters).");
    }
    const res = await client.rpc("admin_mark_deposit_failed", {
      p_deposit_id: depositId,
      p_reason: cleanReason
    });
    assertOk(res, "Unable to mark M-Pesa deposit as failed.");
    await this.refresh();
  }

  async adminUpdateUserBalance({ targetUserId, newBalanceKes, reason }) {
    const client = await this.ensureClient();
    const numericBal = Number(newBalanceKes);
    if (!Number.isFinite(numericBal) || numericBal < 0) {
      throw new Error("Enter a valid wallet balance (KSh 0 or greater).");
    }
    if (String(reason || "").trim().length < 4) {
      throw new Error("Provide a reason or M-Pesa reference (min 4 characters).");
    }
    const res = await client.rpc("admin_update_user_balance", {
      p_target_user_id: targetUserId,
      p_new_available_balance: numericBal,
      p_reason: String(reason).trim()
    });
    const updatedBal = assertOk(res, "Unable to update member balance.");
    await this.refresh();
    return Number(updatedBal ?? numericBal);
  }

  async approveWithdrawal(withdrawalId) {
    const client = this.requireClient();
    const res = await client.rpc("admin_approve_withdrawal", { p_wd_id: withdrawalId });
    assertOk(res, "Unable to approve withdrawal.");
    await this.refresh();
  }

  async rejectWithdrawal(withdrawalId, reason) {
    const client = this.requireClient();
    const res = await client.rpc("admin_reject_withdrawal", { p_wd_id: withdrawalId, p_reason: reason });
    assertOk(res, "Unable to reject withdrawal.");
    await this.refresh();
  }

  async markWithdrawalPaid(withdrawalId, receiptCode) {
    const client = this.requireClient();
    const res = await client.rpc("admin_mark_withdrawal_paid", { p_wd_id: withdrawalId, p_receipt: receiptCode });
    assertOk(res, "Unable to mark withdrawal paid.");
    await this.refresh();
  }

  async runVerifiedDistributionCycle() {
    const client = this.requireClient();
    const res = await client.rpc("admin_run_distribution_cycle");
    const msg = assertOk(res, "Distribution cycle failed.");
    await this.refresh();
    return msg || "Verified distribution cycle completed.";
  }

  async updateMachinePackage(machineId, { name, description, priceKes, durationDays, estimatedPayoutKes, availableUnits, isActive }) {
    const client = this.requireClient();
    if (priceKes < 100 || durationDays < 1 || durationDays > 60 || estimatedPayoutKes < priceKes || availableUnits < 0) {
      throw new Error("Invalid machine price, duration, or units.");
    }
    const patch = {
      purchase_price_kes: priceKes,
      duration_days: durationDays,
      estimated_total_payout_kes: estimatedPayoutKes,
      projected_daily_distribution_kes: Number((estimatedPayoutKes / durationDays).toFixed(2)),
      available_units: availableUnits,
      is_active: isActive
    };
    if (typeof name === "string" && name.trim().length >= 3) {
      patch.name = name.trim();
    }
    if (typeof description === "string" && description.trim().length >= 6) {
      patch.description = description.trim();
    }
    const res = await client
      .from("machines")
      .update(patch)
      .eq("id", machineId);
    assertOk(res, "Unable to update machine package.");
    await this.refresh();
  }

  async updatePlatformConfig(updated) {
    const client = this.requireClient();
    const res = await client
      .from("platform_config")
      .update({
        min_withdrawal_kes: updated.minWithdrawalKes,
        max_platform_daily_withdrawal_kes: updated.maxPlatformDailyWithdrawalKes,
        withdrawal_day_one: updated.withdrawalDayOne,
        withdrawal_day_two: updated.withdrawalDayTwo,
        verified_business_revenue_kes: updated.verifiedBusinessRevenueKes,
        operating_expenses_kes: updated.operatingExpensesKes,
        marketing_budget_kes: updated.marketingBudgetKes,
        referral_bonus_kes: updated.referralBonusKes
      })
      .eq("id", 1);
    assertOk(res, "Unable to save platform config.");
    await this.refresh();
  }

  async toggleUserSuspension(userId, suspend, reason) {
    const client = this.requireClient();
    const res = await client
      .from("profiles")
      .update({
        is_suspended: Boolean(suspend),
        suspension_reason: suspend ? String(reason || "Compliance hold").trim() : ""
      })
      .eq("id", userId);
    assertOk(res, "Unable to update suspension state.");
    await this.refresh();
  }

  async adminReviewKyc(targetUserId, decision, reason = "") {
    const client = await this.ensureClient();
    const normDecision = String(decision || "").trim().toUpperCase();
    const cleanReason = String(reason || "").trim();
    if (normDecision !== "VERIFIED" && normDecision !== "REJECTED") {
      throw new Error("Invalid member approval decision.");
    }
    if (normDecision === "REJECTED" && cleanReason.length < 4) {
      throw new Error("Provide a rejection reason (at least 4 characters).");
    }

    const member = this.state.users.find((u) => u.id === targetUserId);
    const effectiveDocRef = String(member?.kycDocumentRef || "").trim() || (normDecision === "VERIFIED" ? "ADMIN-VERIFIED" : "");

    const res = await client.rpc("admin_review_kyc", {
      p_target_user_id: targetUserId,
      p_decision: normDecision,
      p_reason: cleanReason
    });

    if (res?.error) {
      const msg = String(res.error.message || "");
      const missingRpc = /admin_review_kyc|schema cache|could not find the function/i.test(msg);
      const legacyDocBlock = /kyc document reference|valid kyc/i.test(msg);
      if (missingRpc || (legacyDocBlock && normDecision === "VERIFIED")) {
        if (member) {
          return this.adminUpdateMemberProfile({
            targetUserId,
            fullName: member.fullName,
            phoneNumber: member.phoneNumber,
            mpesaNumber: member.mpesaNumber,
            verificationStatus: normDecision,
            kycDocumentRef: effectiveDocRef,
            isSuspended: member.isSuspended,
            suspensionReason: member.suspensionReason,
            rejectionReason: cleanReason
          }).then(() => normDecision);
        }
        const fallbackPatch = normDecision === "VERIFIED"
          ? {
              verification_status: "VERIFIED",
              kyc_document_ref: effectiveDocRef,
              kyc_rejection_reason: "",
              kyc_reviewed_at: new Date().toISOString()
            }
          : {
              verification_status: "REJECTED",
              kyc_rejection_reason: cleanReason,
              kyc_reviewed_at: new Date().toISOString()
            };
        const fallbackRes = await client
          .from("profiles")
          .update(fallbackPatch)
          .eq("id", targetUserId);
        assertOk(fallbackRes, "Unable to update member verification status.");
        await this.refresh();
        return normDecision;
      }
      throw new Error(msg || "Unable to review member verification.");
    }

    await this.refresh();
    return res?.data || normDecision;
  }

  async adminUpdateMemberProfile({
    targetUserId,
    fullName,
    phoneNumber = "",
    mpesaNumber = "",
    verificationStatus = "UNVERIFIED",
    kycDocumentRef = "",
    isSuspended = false,
    suspensionReason = "",
    rejectionReason = "",
    role = null
  }) {
    const client = await this.ensureClient();
    const cleanName = String(fullName || "").trim();
    if (cleanName.length < 3) {
      throw new Error("Full name must be at least 3 characters.");
    }
    const rawPhone = String(phoneNumber || "").trim();
    const normPhone = rawPhone ? (normalizeKenyanPhone(rawPhone) || rawPhone) : "";
    const rawMpesa = String(mpesaNumber || "").trim();
    const normMpesa = rawMpesa ? (normalizeKenyanPhone(rawMpesa) || rawMpesa) : "";
    const normStatus = String(verificationStatus || "UNVERIFIED").trim().toUpperCase();
    if (!["UNVERIFIED", "VERIFIED", "REJECTED"].includes(normStatus)) {
      throw new Error("Verification status must be UNVERIFIED, VERIFIED, or REJECTED.");
    }

    const res = await client.rpc("admin_update_member_profile", {
      p_target_user_id: targetUserId,
      p_full_name: cleanName,
      p_phone_number: normPhone,
      p_mpesa_number: normMpesa,
      p_verification_status: normStatus,
      p_kyc_document_ref: String(kycDocumentRef || "").trim(),
      p_is_suspended: Boolean(isSuspended),
      p_suspension_reason: isSuspended ? String(suspensionReason || "Compliance hold").trim() : "",
      p_role: role ? String(role).trim().toLowerCase() : null
    });

    if (res?.error) {
      const msg = String(res.error.message || "");
      const missingRpc = /admin_update_member_profile|schema cache|could not find the function/i.test(msg);
      if (missingRpc) {
        const directPatch = {
          full_name: cleanName,
          phone_number: normPhone || null,
          mpesa_number: normMpesa,
          verification_status: normStatus,
          kyc_document_ref: String(kycDocumentRef || "").trim(),
          kyc_rejection_reason: normStatus === "REJECTED" ? String(rejectionReason || "").trim() : "",
          kyc_reviewed_at: new Date().toISOString(),
          is_suspended: Boolean(isSuspended),
          suspension_reason: isSuspended ? String(suspensionReason || "Compliance hold").trim() : ""
        };
        if (role && this.getCurrentAdmin()?.role === "super_admin") {
          directPatch.role = String(role).trim().toLowerCase();
        }
        const fallbackRes = await client
          .from("profiles")
          .update(directPatch)
          .eq("id", targetUserId);
        assertOk(fallbackRes, "Unable to update member profile.");
        await this.refresh();
        return targetUserId;
      }
      throw new Error(msg || "Unable to update member profile.");
    }

    await this.refresh();
    return targetUserId;
  }

  async adminVerifyUser(userId) {
    return this.adminReviewKyc(userId, "VERIFIED");
  }

  async publishAnnouncement(admin, title, body) {
    const client = this.requireClient();
    const res = await client.from("announcements").insert({
      title: String(title || "").trim(),
      body: String(body || "").trim(),
      created_by_name: admin.fullName
    });
    assertOk(res, "Unable to publish announcement.");
    await this.refresh();
  }

  async toggleAnnouncementActive(announcementId, isActive) {
    const client = this.requireClient();
    const res = await client
      .from("announcements")
      .update({ is_active: Boolean(isActive) })
      .eq("id", announcementId);
    assertOk(res, "Unable to update announcement status.");
    await this.refresh();
  }

  async replySupportTicket(ticketId, reply, resolve = true) {
    const client = this.requireClient();
    if (!String(reply || "").trim()) throw new Error("Reply cannot be empty.");
    const res = await client
      .from("support_tickets")
      .update({
        admin_reply: String(reply).trim(),
        status: resolve ? "RESOLVED" : "IN_REVIEW",
        updated_at: new Date().toISOString()
      })
      .eq("id", ticketId);
    assertOk(res, "Unable to update support ticket.");
    await this.refresh();
  }

  getAdminMetrics() {
    const users = this.state.users;
    const contracts = this.state.userMachines;
    const deps = this.state.deposits;
    const wds = this.state.withdrawals;
    const cfg = this.state.platformConfig;
    const catalog = this.state.machines;

    const activeMembers = users.filter((u) => !u.isSuspended);
    const buyers = new Set(contracts.map((c) => c.userId)).size;
    const activeContracts = contracts.filter((c) => !c.isCompleted);
    const pendingDeps = deps.filter((d) =>
      d.status === "PENDING_CONFIRMATION" || d.status === "STK_PUSH_SENT" || d.status === "CALLBACK_RECEIVED" || d.status === "PENDING"
    );
    const approvedDeps = deps.filter((d) => d.status === "VERIFIED_CREDITED" || d.status === "APPROVED");
    const rejectedDeps = deps.filter((d) => d.status === "REJECTED");
    const failedDeps = deps.filter((d) => d.status === "FAILED");

    const approvedDepsSum = approvedDeps.reduce((sum, d) => sum + d.amountKes, 0);
    const pendingWds = wds.filter((w) => w.status === "PENDING_APPROVAL");
    const approvedWds = wds.filter((w) => w.status === "APPROVED");
    const paidWdsSum = wds.filter((w) => w.status === "PAID").reduce((sum, w) => sum + w.amountKes, 0);
    const outstandingContracts = activeContracts.reduce(
      (sum, c) => sum + Math.max(0, c.estimatedTotalPayoutKes - c.actualDistributedKes),
      0
    );
    const walletLiability = users.reduce((sum, u) => sum + u.availableBalanceKes + u.pendingBalanceKes, 0);

    return {
      totalRegisteredUsers: users.length,
      activeMembersCount: activeMembers.length,
      suspendedMembersCount: users.length - activeMembers.length,
      verifiedUsers: users.filter((u) => u.verificationStatus === "VERIFIED").length,
      pendingKycCount: users.filter((u) => u.verificationStatus !== "VERIFIED" && String(u.kycDocumentRef || "").trim().length >= 4).length,
      rejectedKycCount: users.filter((u) => u.verificationStatus === "REJECTED").length,
      unverifiedKycCount: users.filter((u) => u.verificationStatus === "UNVERIFIED").length,
      machineBuyers: buyers,
      activeInvestmentsCount: activeContracts.length,
      activeCatalogPackagesCount: catalog.filter((m) => m.isActive).length,
      totalCatalogPackagesCount: catalog.length,
      totalDepositsCount: deps.length,
      totalDepositsAmountKes: deps.reduce((sum, d) => sum + d.amountKes, 0),
      approvedDepositsCount: approvedDeps.length,
      approvedDepositsAmountKes: approvedDepsSum,
      rejectedDepositsCount: rejectedDeps.length,
      rejectedDepositsAmountKes: rejectedDeps.reduce((sum, d) => sum + d.amountKes, 0),
      failedDepositsCount: failedDeps.length,
      failedDepositsAmountKes: failedDeps.reduce((sum, d) => sum + d.amountKes, 0),
      totalVerifiedInvestmentPaymentsKes: approvedDepsSum,
      totalMachineSalesCount: contracts.length,
      totalMachineSalesVolumeKes: contracts.reduce((s, c) => s + c.purchasePriceKes, 0),
      pendingDepositsCount: pendingDeps.length,
      pendingDepositsAmountKes: pendingDeps.reduce((s, d) => s + d.amountKes, 0),
      totalWithdrawalsCount: wds.length,
      totalWithdrawalsAmountKes: wds.reduce((s, w) => s + w.amountKes, 0),
      pendingWithdrawalsCount: pendingWds.length,
      pendingWithdrawalsAmountKes: pendingWds.reduce((s, w) => s + w.amountKes, 0),
      approvedWithdrawalsCount: approvedWds.length,
      completedPayoutsKes: paidWdsSum,
      verifiedBusinessRevenueKes: cfg.verifiedBusinessRevenueKes,
      operatingExpensesKes: cfg.operatingExpensesKes,
      netRevenueKes: cfg.verifiedBusinessRevenueKes - cfg.operatingExpensesKes,
      outstandingObligationsKes: outstandingContracts + walletLiability
    };
  }
}

export function resolvePostAuthRoute({
  user,
  admin,
  currentRoute = "home",
  explicitHash = "",
  hasAuthCallback = false,
  authEvent = "",
  recoveryMode = false,
  isInitialLaunch = false
}) {
  if (recoveryMode) return "auth";
  if (!user) return currentRoute === "admin" ? "admin" : "auth";

  const isMemberHash = explicitHash && explicitHash !== "admin" && explicitHash !== "auth";
  if (admin) {
    if (
      authEvent === "SIGNED_IN" ||
      hasAuthCallback ||
      currentRoute === "auth" ||
      explicitHash === "admin" ||
      (isInitialLaunch && !isMemberHash)
    ) {
      return "admin";
    }
    return currentRoute || "admin";
  }

  if (
    authEvent === "SIGNED_IN" ||
    hasAuthCallback ||
    currentRoute === "auth" ||
    (isInitialLaunch && (!isMemberHash || explicitHash === "admin"))
  ) {
    return "home";
  }
  return currentRoute === "admin" ? "admin" : currentRoute || "home";
}

export const repository = new MachinaxSupabaseRepository();

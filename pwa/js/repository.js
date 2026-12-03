import { ensureSeededState, saveRawState } from "./db.js";
import { DEMO_USER_ID } from "./seed.js";
import {
  formatKes,
  formatKesCompact,
  generateId,
  generateMemberId,
  generateReferralCode,
  generateSaltHex,
  hashPassword,
  isValidEmail,
  maskPhone,
  normalizeKenyanPhone,
  sha256Hex,
  verifyPassword
} from "./security.js";

class MachinaxPwaRepository {
  constructor() {
    this.state = null;
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn(this.state);
  }

  async init() {
    this.state = await ensureSeededState();
    this.notify();
    return this.state;
  }

  async commit() {
    await saveRawState(this.state);
    this.notify();
  }

  getCurrentUser() {
    const uid = this.state?.session?.activeUserId;
    if (!uid) return null;
    return this.state.users.find((u) => u.id === uid) || null;
  }

  getCurrentAdmin() {
    const aid = this.state?.session?.activeAdminId;
    if (!aid) return null;
    return this.state.admins.find((a) => a.id === aid && a.isActive) || null;
  }

  async appendAuditLog(actorId, actorRole, action, targetEntity, details) {
    const id = generateId("AUD");
    const checksum = await sha256Hex(`${id}|${actorId}|${action}|${targetEntity}|${details}`);
    this.state.auditLogs.unshift({
      id,
      actorId,
      actorRole,
      action,
      targetEntity,
      details,
      checksum,
      createdAt: Date.now()
    });
    if (this.state.auditLogs.length > 250) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 250);
    }
  }

  async loginDemoMember() {
    const demo = this.state.users.find((u) => u.id === DEMO_USER_ID);
    if (!demo) throw new Error("Demo member profile unavailable.");
    this.state.session.activeUserId = demo.id;
    await this.commit();
    return demo;
  }

  async registerUser({ fullName, phone, email, password, referralCode }) {
    const trimmedName = String(fullName || "").trim();
    if (trimmedName.length < 3) throw new Error("Enter your full legal name (at least 3 characters).");
    const normalizedPhone = normalizeKenyanPhone(phone);
    if (!normalizedPhone) throw new Error("Enter a valid Kenyan phone number (e.g., 0712345678 or +254712345678).");
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) throw new Error("Enter a valid email address.");
    if (String(password || "").length < 8) throw new Error("Password must be at least 8 characters long.");

    if (this.state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error("An account with this email already exists.");
    }
    if (this.state.users.some((u) => u.phoneNumber === normalizedPhone)) {
      throw new Error("An account with this Kenyan phone number already exists.");
    }

    const cleanRef = String(referralCode || "").trim().toUpperCase();
    const referrer = cleanRef
      ? this.state.users.find((u) => u.referralCode.toUpperCase() === cleanRef)
      : null;
    if (cleanRef && !referrer) {
      throw new Error(`Referral code '${cleanRef}' was not found.`);
    }

    const salt = generateSaltHex();
    const passwordHash = await hashPassword(password, salt);
    const newUserId = generateId("USR");
    const memberId = generateMemberId();
    const myRefCode = generateReferralCode(trimmedName);

    const newUser = {
      id: newUserId,
      memberId,
      fullName: trimmedName,
      phoneNumber: normalizedPhone,
      email: cleanEmail,
      passwordHash,
      passwordSalt: salt,
      verificationStatus: "UNVERIFIED",
      kycDocumentRef: "",
      mpesaNumber: normalizedPhone,
      availableBalanceKes: 0,
      pendingBalanceKes: 0,
      verifiedDepositsKes: 0,
      totalDistributionsKes: 0,
      totalWithdrawalsKes: 0,
      totalInvestedKes: 0,
      referralCode: myRefCode,
      referredByCode: referrer ? referrer.referralCode : null,
      referralBonusEarnedKes: 0,
      isSuspended: false,
      suspensionReason: "",
      createdAt: Date.now()
    };

    this.state.users.unshift(newUser);
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: newUserId,
      title: "Welcome to MACHINAX (Demo Mode)",
      message: `Member ID ${memberId} created. Complete account verification in Profile before requesting payouts.`,
      category: "ONBOARDING",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(
      newUserId,
      "MEMBER",
      "USER_REGISTERED",
      newUserId,
      `Registered ${memberId} (${maskPhone(normalizedPhone)})`
    );

    if (referrer && !referrer.isSuspended) {
      const cfg = this.state.platformConfig;
      const remainingBudget = cfg.marketingBudgetKes - cfg.marketingBudgetSpentKes;
      const bonus = cfg.referralBonusKes;
      if (remainingBudget >= bonus && bonus > 0) {
        referrer.availableBalanceKes += bonus;
        referrer.referralBonusEarnedKes += bonus;
        cfg.marketingBudgetSpentKes += bonus;
        this.state.referrals.unshift({
          id: generateId("REF"),
          referrerUserId: referrer.id,
          referredUserId: newUserId,
          referredMemberName: trimmedName,
          referredMemberId: memberId,
          referralCode: referrer.referralCode,
          bonusAmountKes: bonus,
          budgetSource: "Approved Marketing Budget (Never Member Deposits)",
          status: "CREDITED",
          createdAt: Date.now()
        });
        const txId = generateId("TX");
        const refCode = generateId("MKT");
        this.state.transactions.unshift({
          id: txId,
          userId: referrer.id,
          type: "REFERRAL_MARKETING_BONUS",
          amountKes: bonus,
          balanceAfterKes: referrer.availableBalanceKes,
          status: "VERIFIED",
          referenceCode: refCode,
          description: `Approved Marketing Budget bonus for referring ${trimmedName} (${memberId})`,
          isSimulated: cfg.isDemoMode,
          immutableHash: await sha256Hex(`${txId}|${referrer.id}|${bonus}|${refCode}`),
          createdAt: Date.now()
        });
        this.state.notifications.unshift({
          id: generateId("NTF"),
          userId: referrer.id,
          title: "Marketing Referral Bonus Credited",
          message: `${formatKes(bonus)} credited from Approved Marketing Budget for referring ${trimmedName}.`,
          category: "REFERRAL",
          isRead: false,
          createdAt: Date.now()
        });
      }
    }

    this.state.session.activeUserId = newUser.id;
    await this.commit();
    return newUser;
  }

  async loginUser(identifier, password) {
    const clean = String(identifier || "").trim();
    if (!clean || !password) throw new Error("Enter your email/phone and password.");
    const phone = normalizeKenyanPhone(clean);
    const user = phone
      ? this.state.users.find((u) => u.phoneNumber === phone)
      : this.state.users.find((u) => u.email.toLowerCase() === clean.toLowerCase());
    if (!user) throw new Error("Invalid credentials. Account not found.");

    const ok = await verifyPassword(password, user.passwordSalt, user.passwordHash);
    if (!ok) throw new Error("Invalid credentials. Please check your password.");
    if (user.isSuspended) {
      throw new Error(`Account suspended: ${user.suspensionReason || "Contact Machinax compliance."}`);
    }
    this.state.session.activeUserId = user.id;
    await this.commit();
    return user;
  }

  async recoverPassword(email, rawPhone, newPassword) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const phone = normalizeKenyanPhone(rawPhone);
    if (!phone) throw new Error("Enter your registered Kenyan phone number.");
    if (String(newPassword || "").length < 8) throw new Error("New password must be at least 8 characters.");
    const user = this.state.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || user.phoneNumber !== phone) {
      throw new Error("No account matched that email and Kenyan phone number.");
    }
    const salt = generateSaltHex();
    user.passwordSalt = salt;
    user.passwordHash = await hashPassword(newPassword, salt);
    await this.appendAuditLog(user.id, "MEMBER", "PASSWORD_RECOVERED", user.id, `Password reset for ${user.memberId}`);
    await this.commit();
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error("User not found.");
    const ok = await verifyPassword(currentPassword, user.passwordSalt, user.passwordHash);
    if (!ok) throw new Error("Current password is incorrect.");
    if (String(newPassword || "").length < 8) throw new Error("New password must be at least 8 characters.");
    const salt = generateSaltHex();
    user.passwordSalt = salt;
    user.passwordHash = await hashPassword(newPassword, salt);
    await this.appendAuditLog(user.id, "MEMBER", "PASSWORD_CHANGED", user.id, "Member updated password");
    await this.commit();
  }

  async submitVerification(userId, docRef, otpVerified) {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error("User not found.");
    const trimmed = String(docRef || "").trim();
    if (trimmed.length < 4) throw new Error("Enter a valid National ID / Passport reference (min 4 chars).");
    if (!otpVerified) throw new Error("Confirm the Demo OTP verification code first.");
    user.verificationStatus = "VERIFIED";
    user.kycDocumentRef = `KE-DOC-${trimmed.slice(0, 6)}`;
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: user.id,
      title: "Account Verification Approved",
      message: `Your Demo KYC and Kenyan phone verification for ${user.memberId} is now Verified.`,
      category: "VERIFICATION",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(user.id, "MEMBER", "ACCOUNT_VERIFIED", user.id, "Demo KYC verification completed");
    await this.commit();
  }

  async updateMpesaNumber(userId, rawPhone) {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error("User not found.");
    const normalized = normalizeKenyanPhone(rawPhone);
    if (!normalized) throw new Error("Enter a valid Kenyan M-Pesa number (07XX or 01XX).");
    user.mpesaNumber = normalized;
    await this.appendAuditLog(user.id, "MEMBER", "MPESA_NUMBER_UPDATED", user.id, `Updated M-Pesa to ${maskPhone(normalized)}`);
    await this.commit();
  }

  async logoutMember() {
    this.state.session.activeUserId = null;
    await this.commit();
  }

  async purchaseMachine(userId, machineId) {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error("Member account not found.");
    if (user.isSuspended) throw new Error("Account is suspended. Purchases disabled.");
    const machine = this.state.machines.find((m) => m.id === machineId);
    if (!machine) throw new Error("Machine package not found.");
    if (!machine.isActive) throw new Error("This machine package is currently paused by Admin.");
    if (machine.availableUnits <= 0) throw new Error(`No available units remaining for ${machine.name}.`);
    if (user.availableBalanceKes < machine.purchasePriceKes) {
      throw new Error(
        `Insufficient wallet balance. Need ${formatKes(machine.purchasePriceKes)}, have ${formatKes(user.availableBalanceKes)}.`
      );
    }

    const cfg = this.state.platformConfig;
    user.availableBalanceKes -= machine.purchasePriceKes;
    user.totalInvestedKes += machine.purchasePriceKes;
    machine.availableUnits -= 1;
    machine.totalSoldUnits += 1;

    const contractRef = generateId("CNT");
    const contract = {
      id: generateId("UM"),
      userId: user.id,
      machineId: machine.id,
      machineName: machine.name,
      category: machine.category,
      visualType: machine.visualType,
      purchasePriceKes: machine.purchasePriceKes,
      durationDays: machine.durationDays,
      estimatedTotalPayoutKes: machine.estimatedTotalPayoutKes,
      projectedDailyDistributionKes: machine.projectedDailyDistributionKes,
      actualDistributedKes: 0,
      daysPaid: 0,
      purchasedAt: Date.now(),
      completedAt: null,
      isCompleted: false,
      contractReference: contractRef
    };
    this.state.userMachines.unshift(contract);

    const txId = generateId("TX");
    this.state.transactions.unshift({
      id: txId,
      userId: user.id,
      type: "MACHINE_PURCHASE",
      amountKes: machine.purchasePriceKes,
      balanceAfterKes: user.availableBalanceKes,
      status: "COMPLETED",
      referenceCode: contractRef,
      description: `Purchased ${machine.name} (${machine.durationDays}-day revenue-share contract)`,
      isSimulated: cfg.isDemoMode,
      immutableHash: await sha256Hex(`${txId}|${user.id}|${machine.purchasePriceKes}|${contractRef}`),
      createdAt: Date.now()
    });
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: user.id,
      title: "Machine Contract Activated",
      message: `${machine.name} (${contractRef}) is now active for ${machine.durationDays} days. Distributions depend on verified business revenue.`,
      category: "MACHINE",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(
      user.id,
      "MEMBER",
      "MACHINE_PURCHASED",
      contract.id,
      `Purchased ${machine.code} for ${formatKes(machine.purchasePriceKes)} (${contractRef})`
    );
    await this.commit();
    return contract;
  }

  async initiateMpesaDeposit(userId, amountKes, rawPhone) {
    const amount = Number(amountKes);
    if (!Number.isFinite(amount) || amount < 100 || amount > 150000) {
      throw new Error("Deposit amount must be between KSh 100 and KSh 150,000.");
    }
    const phone = normalizeKenyanPhone(rawPhone);
    if (!phone) throw new Error("Enter a valid Kenyan Safaricom M-Pesa phone number.");
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error("User not found.");
    if (user.isSuspended) throw new Error("Suspended accounts cannot initiate deposits.");

    const deposit = {
      id: generateId("DEP"),
      userId: user.id,
      userName: user.fullName,
      mpesaPhone: phone,
      amountKes: amount,
      checkoutRequestId: `ws_CO_DEMO_${String(Date.now()).slice(-8)}`,
      merchantRequestId: `29115-${Math.floor(10000000 + Math.random() * 90000000)}-1`,
      mpesaReceiptNumber: "",
      status: "STK_PUSH_SENT",
      callbackPayloadJson: "",
      failureReason: "",
      isSimulated: this.state.platformConfig.isDemoMode,
      createdAt: Date.now(),
      verifiedAt: null,
      verifiedByAdmin: null
    };
    this.state.deposits.unshift(deposit);
    await this.appendAuditLog(
      user.id,
      "MEMBER",
      "DARAJA_STK_INITIATED",
      deposit.id,
      `STK Push initiated for ${formatKes(amount)} to ${maskPhone(phone)} (awaiting callback)`
    );
    await this.commit();
    return deposit;
  }

  async simulateDarajaCallback(depositId) {
    const dep = this.state.deposits.find((d) => d.id === depositId);
    if (!dep) throw new Error("Deposit request not found.");
    if (dep.status !== "STK_PUSH_SENT") throw new Error("Deposit is not awaiting callback.");
    const receipt = `SIM-DAR-${Math.floor(100000 + Math.random() * 900000)}`;
    dep.status = "CALLBACK_RECEIVED";
    dep.mpesaReceiptNumber = receipt;
    dep.callbackPayloadJson = JSON.stringify({
      Body: {
        stkCallback: {
          CheckoutRequestID: dep.checkoutRequestId,
          ResultCode: 0,
          ResultDesc: "The service request is processed successfully.",
          MpesaReceiptNumber: receipt,
          Amount: Math.round(dep.amountKes)
        }
      }
    });
    await this.appendAuditLog(
      "DARAJA_WEBHOOK",
      "PAYMENT_GATEWAY",
      "MPESA_CALLBACK_RECEIVED",
      dep.id,
      `Callback received (${receipt}). Pending server/admin verification before wallet credit.`
    );
    await this.commit();
    return dep;
  }

  async verifyDepositServerSide(depositId, verifierActor = "DARAJA_RECONCILER") {
    const dep = this.state.deposits.find((d) => d.id === depositId);
    if (!dep) throw new Error("Deposit record not found.");
    if (dep.status === "VERIFIED_CREDITED") throw new Error("Deposit already verified & credited (double-credit blocked).");
    if (dep.status !== "CALLBACK_RECEIVED") {
      throw new Error("Cannot credit deposit before verified Daraja callback is received.");
    }
    const user = this.state.users.find((u) => u.id === dep.userId);
    if (!user) throw new Error("Member not found.");

    const cfg = this.state.platformConfig;
    dep.status = "VERIFIED_CREDITED";
    dep.verifiedAt = Date.now();
    dep.verifiedByAdmin = verifierActor;

    user.availableBalanceKes += dep.amountKes;
    user.verifiedDepositsKes += dep.amountKes;

    const txId = generateId("TX");
    this.state.transactions.unshift({
      id: txId,
      userId: user.id,
      type: "DEPOSIT",
      amountKes: dep.amountKes,
      balanceAfterKes: user.availableBalanceKes,
      status: "VERIFIED",
      referenceCode: dep.mpesaReceiptNumber || dep.checkoutRequestId,
      description: `Verified M-Pesa Daraja deposit (${cfg.isDemoMode ? "Demo Mode" : "Live"})`,
      isSimulated: cfg.isDemoMode,
      immutableHash: await sha256Hex(`${txId}|${user.id}|${dep.amountKes}|${dep.mpesaReceiptNumber}`),
      createdAt: Date.now()
    });
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: user.id,
      title: "M-Pesa Deposit Verified",
      message: `${formatKes(dep.amountKes)} (${dep.mpesaReceiptNumber}) verified and credited to your wallet.`,
      category: "WALLET",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(
      verifierActor,
      "FINANCE_RECONCILER",
      "DEPOSIT_VERIFIED_CREDITED",
      dep.id,
      `Reconciled ${formatKes(dep.amountKes)} (${dep.mpesaReceiptNumber}) for ${user.memberId}`
    );
    await this.commit();
  }

  async failMpesaDeposit(depositId, reason) {
    const dep = this.state.deposits.find((d) => d.id === depositId);
    if (!dep) throw new Error("Deposit not found.");
    if (dep.status === "VERIFIED_CREDITED") throw new Error("Already credited deposits cannot be marked failed.");
    dep.status = "FAILED";
    dep.failureReason = reason || "Cancelled or timed out at M-Pesa prompt";
    await this.appendAuditLog("SYSTEM", "PAYMENT_GATEWAY", "DEPOSIT_FAILED", dep.id, dep.failureReason);
    await this.commit();
  }

  async requestWithdrawal(userId, amountKes, rawPhone, idempotencyKey) {
    const cfg = this.state.platformConfig;
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error("Member account not found.");
    if (user.isSuspended) throw new Error("Account suspended. Withdrawals are locked.");
    if (user.verificationStatus !== "VERIFIED") {
      throw new Error("Complete account verification in Profile before withdrawing.");
    }
    const phone = normalizeKenyanPhone(rawPhone);
    if (!phone) throw new Error("Enter a valid Kenyan M-Pesa number.");
    if (phone !== user.mpesaNumber) {
      throw new Error(`Withdrawals can only go to your registered M-Pesa number (${maskPhone(user.mpesaNumber)}).`);
    }
    const amount = Number(amountKes);
    if (!Number.isFinite(amount) || amount < cfg.minWithdrawalKes) {
      throw new Error(`Minimum withdrawal is ${formatKesCompact(cfg.minWithdrawalKes)}.`);
    }
    if (amount > user.availableBalanceKes) {
      throw new Error(`Insufficient available balance (${formatKes(user.availableBalanceKes)}).`);
    }
    if (this.state.withdrawals.some((w) => w.idempotencyKey === idempotencyKey)) {
      throw new Error("Duplicate submission prevented.");
    }
    if (
      this.state.withdrawals.some(
        (w) => w.userId === userId && (w.status === "PENDING_APPROVAL" || w.status === "APPROVED")
      )
    ) {
      throw new Error("You already have an active withdrawal request pending processing. Duplicate requests are blocked.");
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const usedToday = this.state.withdrawals
      .filter((w) => w.requestedAt >= startOfDay.getTime() && w.status !== "REJECTED")
      .reduce((sum, w) => sum + w.amountKes, 0);
    if (usedToday + amount > cfg.maxPlatformDailyWithdrawalKes) {
      throw new Error(
        `Platform daily withdrawal limit (${formatKesCompact(cfg.maxPlatformDailyWithdrawalKes)}) reached for today.`
      );
    }

    user.availableBalanceKes -= amount;
    user.pendingBalanceKes += amount;

    const wd = {
      id: generateId("WD"),
      userId: user.id,
      userName: user.fullName,
      mpesaPhone: phone,
      amountKes: amount,
      status: "PENDING_APPROVAL",
      idempotencyKey,
      scheduledWindow: `${cfg.withdrawalDayOne} & ${cfg.withdrawalDayTwo} Payout Window`,
      adminNote: "",
      rejectionReason: "",
      mpesaB2cReceipt: "",
      isSimulated: cfg.isDemoMode,
      requestedAt: Date.now(),
      processedAt: null,
      processedByAdmin: null
    };
    this.state.withdrawals.unshift(wd);

    const txId = generateId("TX");
    this.state.transactions.unshift({
      id: txId,
      userId: user.id,
      type: "WITHDRAWAL_REQUEST",
      amountKes: amount,
      balanceAfterKes: user.availableBalanceKes,
      status: "PENDING",
      referenceCode: wd.id,
      description: `Withdrawal queued for ${cfg.withdrawalDayOne}/${cfg.withdrawalDayTwo} processing`,
      isSimulated: cfg.isDemoMode,
      immutableHash: await sha256Hex(`${txId}|${user.id}|${amount}|${wd.id}`),
      createdAt: Date.now()
    });
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: user.id,
      title: "Withdrawal Request Submitted",
      message: `${formatKes(amount)} placed in pending payout queue (${cfg.withdrawalDayOne} & ${cfg.withdrawalDayTwo} schedule).`,
      category: "PAYOUT",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(
      user.id,
      "MEMBER",
      "WITHDRAWAL_REQUESTED",
      wd.id,
      `Requested ${formatKes(amount)} to ${maskPhone(phone)}`
    );
    await this.commit();
    return wd;
  }

  // Admin Governance
  async claimFirstAdminAccount(fullName, email, password) {
    if (this.state.admins.length > 0) {
      throw new Error("An admin account is already configured. Sign in with your admin credentials.");
    }
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) throw new Error("Enter a valid admin email address.");
    if (String(fullName || "").trim().length < 3) throw new Error("Enter admin full name.");
    if (String(password || "").length < 8) throw new Error("Admin password must be at least 8 characters.");

    const salt = generateSaltHex();
    const admin = {
      id: generateId("ADM"),
      email: cleanEmail,
      fullName: String(fullName).trim(),
      role: "SUPER_ADMIN",
      passwordHash: await hashPassword(password, salt),
      passwordSalt: salt,
      isActive: true,
      createdAt: Date.now()
    };
    this.state.admins.push(admin);
    this.state.session.activeAdminId = admin.id;
    await this.appendAuditLog(admin.id, "SUPER_ADMIN", "ADMIN_CLAIMED", admin.id, `First-run Super Admin claimed: ${cleanEmail}`);
    await this.commit();
    return admin;
  }

  async loginAdmin(email, password) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const admin = this.state.admins.find((a) => a.email.toLowerCase() === cleanEmail);
    if (!admin) throw new Error("Admin account not found.");
    if (!admin.isActive) throw new Error("This admin account is deactivated.");
    const ok = await verifyPassword(password, admin.passwordSalt, admin.passwordHash);
    if (!ok) throw new Error("Invalid admin credentials.");
    this.state.session.activeAdminId = admin.id;
    await this.commit();
    return admin;
  }

  async createSecondaryAdmin(actingAdmin, fullName, email, role, password) {
    if (actingAdmin.role !== "SUPER_ADMIN") {
      throw new Error("Only Super Admin can provision additional admin roles.");
    }
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) throw new Error("Invalid email address.");
    if (this.state.admins.some((a) => a.email.toLowerCase() === cleanEmail)) {
      throw new Error("Admin email already exists.");
    }
    if (String(password || "").length < 8) throw new Error("Password must be at least 8 characters.");

    const salt = generateSaltHex();
    const admin = {
      id: generateId("ADM"),
      email: cleanEmail,
      fullName: String(fullName || "").trim() || cleanEmail,
      role,
      passwordHash: await hashPassword(password, salt),
      passwordSalt: salt,
      isActive: true,
      createdAt: Date.now()
    };
    this.state.admins.push(admin);
    await this.appendAuditLog(actingAdmin.id, actingAdmin.role, "ADMIN_ROLE_CREATED", admin.id, `Created ${role} for ${cleanEmail}`);
    await this.commit();
    return admin;
  }

  async logoutAdmin() {
    this.state.session.activeAdminId = null;
    await this.commit();
  }

  canManageFinance(admin) {
    return admin && (admin.role === "SUPER_ADMIN" || admin.role === "FINANCE_ADMIN");
  }

  async approveWithdrawal(admin, withdrawalId) {
    if (!this.canManageFinance(admin)) throw new Error(`Role ${admin?.role} lacks Finance permissions.`);
    const wd = this.state.withdrawals.find((w) => w.id === withdrawalId);
    if (!wd) throw new Error("Withdrawal request not found.");
    if (wd.status !== "PENDING_APPROVAL") throw new Error("Only pending requests can be approved.");

    wd.status = "APPROVED";
    wd.adminNote = "Approved for scheduled M-Pesa B2C batch";
    wd.processedAt = Date.now();
    wd.processedByAdmin = admin.email;
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: wd.userId,
      title: "Withdrawal Approved",
      message: `Your ${formatKes(wd.amountKes)} withdrawal is approved and queued for M-Pesa disbursement.`,
      category: "PAYOUT",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(admin.id, admin.role, "WITHDRAWAL_APPROVED", wd.id, `Approved ${formatKes(wd.amountKes)} for ${wd.userName}`);
    await this.commit();
  }

  async rejectWithdrawal(admin, withdrawalId, reason) {
    if (!this.canManageFinance(admin)) throw new Error(`Role ${admin?.role} lacks Finance permissions.`);
    const cleanReason = String(reason || "").trim();
    if (cleanReason.length < 4) throw new Error("Provide a clear rejection reason for the audit log.");
    const wd = this.state.withdrawals.find((w) => w.id === withdrawalId);
    if (!wd) throw new Error("Withdrawal not found.");
    if (wd.status === "PAID" || wd.status === "REJECTED") {
      throw new Error("Cannot reject an already finalized withdrawal.");
    }
    const user = this.state.users.find((u) => u.id === wd.userId);
    if (!user) throw new Error("Member not found.");

    user.availableBalanceKes += wd.amountKes;
    user.pendingBalanceKes = Math.max(0, user.pendingBalanceKes - wd.amountKes);
    wd.status = "REJECTED";
    wd.rejectionReason = cleanReason;
    wd.processedAt = Date.now();
    wd.processedByAdmin = admin.email;

    const txId = generateId("TX");
    this.state.transactions.unshift({
      id: txId,
      userId: user.id,
      type: "WITHDRAWAL_REFUND",
      amountKes: wd.amountKes,
      balanceAfterKes: user.availableBalanceKes,
      status: "COMPLETED",
      referenceCode: wd.id,
      description: `Withdrawal rejected (${cleanReason}) — funds returned to available balance`,
      isSimulated: this.state.platformConfig.isDemoMode,
      immutableHash: await sha256Hex(`${txId}|${user.id}|${wd.amountKes}|REFUND`),
      createdAt: Date.now()
    });
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: user.id,
      title: "Withdrawal Rejected & Refunded",
      message: `${formatKes(wd.amountKes)} returned to available balance. Reason: ${cleanReason}`,
      category: "PAYOUT",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(admin.id, admin.role, "WITHDRAWAL_REJECTED", wd.id, `Rejected ${wd.id}: ${cleanReason}`);
    await this.commit();
  }

  async markWithdrawalPaid(admin, withdrawalId, b2cReceipt) {
    if (!this.canManageFinance(admin)) throw new Error(`Role ${admin?.role} lacks Finance permissions.`);
    const cleanReceipt = String(b2cReceipt || "").trim().toUpperCase();
    if (cleanReceipt.length < 5) throw new Error("Enter a valid M-Pesa B2C reference code.");
    const wd = this.state.withdrawals.find((w) => w.id === withdrawalId);
    if (!wd) throw new Error("Withdrawal not found.");
    if (wd.status === "PAID") throw new Error("Double payment prevented: already marked PAID.");
    if (wd.status !== "APPROVED") throw new Error("Withdrawal must be APPROVED before marking as PAID.");
    const user = this.state.users.find((u) => u.id === wd.userId);
    if (!user) throw new Error("Member not found.");

    user.pendingBalanceKes = Math.max(0, user.pendingBalanceKes - wd.amountKes);
    user.totalWithdrawalsKes += wd.amountKes;
    wd.status = "PAID";
    wd.mpesaB2cReceipt = cleanReceipt;
    wd.processedAt = Date.now();
    wd.processedByAdmin = admin.email;

    const txId = generateId("TX");
    this.state.transactions.unshift({
      id: txId,
      userId: user.id,
      type: "WITHDRAWAL_PAID",
      amountKes: wd.amountKes,
      balanceAfterKes: user.availableBalanceKes,
      status: "COMPLETED",
      referenceCode: cleanReceipt,
      description: `M-Pesa B2C payout completed to ${maskPhone(wd.mpesaPhone)}`,
      isSimulated: this.state.platformConfig.isDemoMode,
      immutableHash: await sha256Hex(`${txId}|${user.id}|${wd.amountKes}|${cleanReceipt}`),
      createdAt: Date.now()
    });
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: user.id,
      title: "M-Pesa Payout Completed",
      message: `${formatKes(wd.amountKes)} sent to ${maskPhone(wd.mpesaPhone)}. Receipt: ${cleanReceipt}`,
      category: "PAYOUT",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(admin.id, admin.role, "WITHDRAWAL_PAID", wd.id, `Marked ${wd.id} PAID with B2C receipt ${cleanReceipt}`);
    await this.commit();
  }

  async runVerifiedDistributionCycle(admin) {
    if (!this.canManageFinance(admin)) throw new Error(`Role ${admin?.role} lacks Finance permissions.`);
    const cfg = this.state.platformConfig;
    const netAvailable = cfg.verifiedBusinessRevenueKes - cfg.operatingExpensesKes;
    const active = this.state.userMachines.filter((m) => !m.isCompleted);
    if (active.length === 0) throw new Error("No active machine contracts require distribution.");

    const totalCyclePayout = active.reduce((sum, contract) => {
      const cap = Math.max(0, contract.estimatedTotalPayoutKes - contract.actualDistributedKes);
      return sum + Math.min(contract.projectedDailyDistributionKes, cap);
    }, 0);

    if (netAvailable < totalCyclePayout) {
      throw new Error(
        `Insufficient verified net business revenue (${formatKes(netAvailable)}) to cover ${formatKes(totalCyclePayout)}.`
      );
    }

    let updatedCount = 0;
    let distributedSum = 0;
    for (const contract of active) {
      const user = this.state.users.find((u) => u.id === contract.userId);
      if (!user || user.isSuspended) continue;

      const cap = Math.max(0, contract.estimatedTotalPayoutKes - contract.actualDistributedKes);
      const dailyShare = Math.min(contract.projectedDailyDistributionKes, cap);
      contract.daysPaid += 1;
      contract.actualDistributedKes += dailyShare;
      if (contract.daysPaid >= contract.durationDays) {
        contract.isCompleted = true;
        contract.completedAt = Date.now();
      }
      user.availableBalanceKes += dailyShare;
      user.totalDistributionsKes += dailyShare;

      const txId = generateId("TX");
      const refCode = generateId("DIST");
      this.state.transactions.unshift({
        id: txId,
        userId: user.id,
        type: "REVENUE_DISTRIBUTION",
        amountKes: dailyShare,
        balanceAfterKes: user.availableBalanceKes,
        status: "VERIFIED",
        referenceCode: refCode,
        description: `Verified revenue distribution (${contract.machineName} • Day ${contract.daysPaid}/${contract.durationDays})`,
        isSimulated: cfg.isDemoMode,
        immutableHash: await sha256Hex(`${txId}|${user.id}|${dailyShare}|${refCode}`),
        createdAt: Date.now()
      });
      this.state.notifications.unshift({
        id: generateId("NTF"),
        userId: user.id,
        title: contract.isCompleted ? "Machine Contract Completed" : "Daily Distribution Credited",
        message: `${formatKes(dailyShare)} credited from verified revenue for ${contract.machineName} (Day ${contract.daysPaid}/${contract.durationDays}).`,
        category: "DISTRIBUTION",
        isRead: false,
        createdAt: Date.now()
      });
      updatedCount += 1;
      distributedSum += dailyShare;
    }

    await this.appendAuditLog(
      admin.id,
      admin.role,
      "REVENUE_CYCLE_DISTRIBUTED",
      "user_machines",
      `Distributed ${formatKes(distributedSum)} across ${updatedCount} active contracts from verified revenue.`
    );
    await this.commit();
    return `Distributed ${formatKes(distributedSum)} across ${updatedCount} active contracts.`;
  }

  async updateMachinePackage(admin, machineId, { priceKes, durationDays, estimatedPayoutKes, availableUnits, isActive }) {
    if (admin.role !== "SUPER_ADMIN" && admin.role !== "OPERATIONS_ADMIN") {
      throw new Error(`Role ${admin.role} lacks Machine Management permissions.`);
    }
    const machine = this.state.machines.find((m) => m.id === machineId);
    if (!machine) throw new Error("Machine package not found.");
    if (priceKes < 100 || durationDays < 1 || durationDays > 60 || estimatedPayoutKes < priceKes || availableUnits < 0) {
      throw new Error("Invalid machine pricing, duration, or unit values.");
    }
    machine.purchasePriceKes = priceKes;
    machine.durationDays = durationDays;
    machine.estimatedTotalPayoutKes = estimatedPayoutKes;
    machine.projectedDailyDistributionKes = estimatedPayoutKes / durationDays;
    machine.availableUnits = availableUnits;
    machine.isActive = isActive;

    await this.appendAuditLog(
      admin.id,
      admin.role,
      "MACHINE_PACKAGE_UPDATED",
      machine.id,
      `Updated ${machine.code}: Price ${formatKesCompact(priceKes)}, ${durationDays}d, Payout ${formatKesCompact(estimatedPayoutKes)}, Units ${availableUnits}`
    );
    await this.commit();
  }

  async updatePlatformConfig(admin, updated) {
    if (!this.canManageFinance(admin)) throw new Error("Insufficient permissions to modify platform configuration.");
    if (updated.minWithdrawalKes < 50 || updated.maxPlatformDailyWithdrawalKes < updated.minWithdrawalKes) {
      throw new Error("Withdrawal limits are invalid.");
    }
    this.state.platformConfig = { ...this.state.platformConfig, ...updated };
    await this.appendAuditLog(
      admin.id,
      admin.role,
      "PLATFORM_CONFIG_UPDATED",
      "platform_config",
      `Min WD ${formatKesCompact(updated.minWithdrawalKes)}, Max/day ${formatKesCompact(updated.maxPlatformDailyWithdrawalKes)}, Days ${updated.withdrawalDayOne}/${updated.withdrawalDayTwo}`
    );
    await this.commit();
  }

  async toggleUserSuspension(admin, userId, suspend, reason) {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error("User not found.");
    const cleanReason = suspend ? String(reason || "").trim() || "Suspended by compliance review" : "";
    user.isSuspended = suspend;
    user.suspensionReason = cleanReason;
    await this.appendAuditLog(
      admin.id,
      admin.role,
      suspend ? "USER_SUSPENDED" : "USER_REACTIVATED",
      user.id,
      `${user.memberId}: ${cleanReason}`
    );
    await this.commit();
  }

  async adminVerifyUser(admin, userId) {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error("User not found.");
    user.verificationStatus = "VERIFIED";
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: user.id,
      title: "Account Verified by Compliance",
      message: `Your Machinax member account ${user.memberId} has been marked Verified.`,
      category: "VERIFICATION",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(admin.id, admin.role, "USER_KYC_APPROVED", user.id, `Verified ${user.memberId}`);
    await this.commit();
  }

  async publishAnnouncement(admin, title, body, severity = "NOTICE") {
    if (!String(title || "").trim() || !String(body || "").trim()) {
      throw new Error("Announcement title and message are required.");
    }
    const ann = {
      id: generateId("ANN"),
      title: String(title).trim(),
      body: String(body).trim(),
      severity,
      isActive: true,
      createdByAdmin: admin.fullName,
      createdAt: Date.now()
    };
    this.state.announcements.unshift(ann);
    await this.appendAuditLog(admin.id, admin.role, "ANNOUNCEMENT_PUBLISHED", ann.id, ann.title);
    await this.commit();
  }

  async submitSupportTicket(userId, subject, category, message) {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error("User not found.");
    if (String(subject || "").trim().length < 3 || String(message || "").trim().length < 8) {
      throw new Error("Enter a clear subject and description (at least 8 chars).");
    }
    const ticket = {
      id: generateId("SUP"),
      userId: user.id,
      userName: user.fullName,
      subject: String(subject).trim(),
      category: String(category || "General").trim(),
      message: String(message).trim(),
      status: "OPEN",
      adminReply: "",
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    this.state.supportTickets.unshift(ticket);
    await this.appendAuditLog(user.id, "MEMBER", "SUPPORT_TICKET_OPENED", ticket.id, ticket.subject);
    await this.commit();
  }

  async replySupportTicket(admin, ticketId, reply, resolve = true) {
    const ticket = this.state.supportTickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error("Support ticket not found.");
    if (!String(reply || "").trim()) throw new Error("Reply cannot be empty.");
    ticket.adminReply = String(reply).trim();
    ticket.status = resolve ? "RESOLVED" : "IN_REVIEW";
    ticket.updatedAt = Date.now();
    this.state.notifications.unshift({
      id: generateId("NTF"),
      userId: ticket.userId,
      title: "Support Ticket Updated",
      message: `Admin replied to '${ticket.subject}': ${ticket.adminReply}`,
      category: "SUPPORT",
      isRead: false,
      createdAt: Date.now()
    });
    await this.appendAuditLog(admin.id, admin.role, "SUPPORT_TICKET_REPLIED", ticket.id, `Status=${ticket.status}`);
    await this.commit();
  }

  async markAllNotificationsRead(userId) {
    let changed = false;
    for (const n of this.state.notifications) {
      if (n.userId === userId && !n.isRead) {
        n.isRead = true;
        changed = true;
      }
    }
    if (changed) await this.commit();
  }

  getAdminMetrics() {
    const users = this.state.users;
    const contracts = this.state.userMachines;
    const deps = this.state.deposits;
    const wds = this.state.withdrawals;
    const cfg = this.state.platformConfig;

    const buyers = new Set(contracts.map((c) => c.userId)).size;
    const activeContracts = contracts.filter((c) => !c.isCompleted);
    const pendingDeps = deps.filter((d) => d.status === "STK_PUSH_SENT" || d.status === "CALLBACK_RECEIVED");
    const verifiedDepsSum = deps
      .filter((d) => d.status === "VERIFIED_CREDITED")
      .reduce((sum, d) => sum + d.amountKes, 0);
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
      verifiedUsers: users.filter((u) => u.verificationStatus === "VERIFIED").length,
      machineBuyers: buyers,
      activeInvestmentsCount: activeContracts.length,
      totalVerifiedInvestmentPaymentsKes: verifiedDepsSum,
      totalMachineSalesCount: contracts.length,
      totalMachineSalesVolumeKes: contracts.reduce((s, c) => s + c.purchasePriceKes, 0),
      pendingDepositsCount: pendingDeps.length,
      pendingDepositsAmountKes: pendingDeps.reduce((s, d) => s + d.amountKes, 0),
      pendingWithdrawalsCount: pendingWds.length,
      approvedWithdrawalsCount: approvedWds.length,
      completedPayoutsKes: paidWdsSum,
      verifiedBusinessRevenueKes: cfg.verifiedBusinessRevenueKes,
      operatingExpensesKes: cfg.operatingExpensesKes,
      netRevenueKes: cfg.verifiedBusinessRevenueKes - cfg.operatingExpensesKes,
      outstandingObligationsKes: outstandingContracts + walletLiability
    };
  }
}

export const repository = new MachinaxPwaRepository();

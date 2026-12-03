package com.example.data.repository

import androidx.room.withTransaction
import com.example.data.local.MachinaxDatabase
import com.example.data.local.SeedData
import com.example.data.local.SessionPreferences
import com.example.data.model.AccountVerificationStatus
import com.example.data.model.AdminAccountEntity
import com.example.data.model.AdminRole
import com.example.data.model.AnnouncementEntity
import com.example.data.model.AuditLogEntity
import com.example.data.model.DepositRequestEntity
import com.example.data.model.DepositStatus
import com.example.data.model.MachinePackageEntity
import com.example.data.model.NotificationEntity
import com.example.data.model.PlatformConfigEntity
import com.example.data.model.ReferralRecordEntity
import com.example.data.model.SupportTicketEntity
import com.example.data.model.SupportTicketStatus
import com.example.data.model.TransactionStatus
import com.example.data.model.TransactionType
import com.example.data.model.UserEntity
import com.example.data.model.UserMachineEntity
import com.example.data.model.WalletTransactionEntity
import com.example.data.model.WithdrawalRequestEntity
import com.example.data.model.WithdrawalStatus
import com.example.data.security.SecurityUtils
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import java.util.Calendar

class MachinaxRepository(
    private val db: MachinaxDatabase,
    private val sessionPrefs: SessionPreferences
) {
    private val dao = db.machinaxDao()

    val activeUserIdFlow: Flow<String?> = sessionPrefs.activeUserIdFlow
    val activeAdminIdFlow: Flow<String?> = sessionPrefs.activeAdminIdFlow

    @OptIn(ExperimentalCoroutinesApi::class)
    val currentUserFlow: Flow<UserEntity?> = sessionPrefs.activeUserIdFlow.flatMapLatest { uid ->
        if (uid.isNullOrBlank()) flowOf(null) else dao.observeUser(uid)
    }

    @OptIn(ExperimentalCoroutinesApi::class)
    val currentUserMachinesFlow: Flow<List<UserMachineEntity>> = sessionPrefs.activeUserIdFlow.flatMapLatest { uid ->
        if (uid.isNullOrBlank()) flowOf(emptyList()) else dao.observeUserMachines(uid)
    }

    @OptIn(ExperimentalCoroutinesApi::class)
    val currentUserTransactionsFlow: Flow<List<WalletTransactionEntity>> = sessionPrefs.activeUserIdFlow.flatMapLatest { uid ->
        if (uid.isNullOrBlank()) flowOf(emptyList()) else dao.observeUserTransactions(uid)
    }

    @OptIn(ExperimentalCoroutinesApi::class)
    val currentUserDepositsFlow: Flow<List<DepositRequestEntity>> = sessionPrefs.activeUserIdFlow.flatMapLatest { uid ->
        if (uid.isNullOrBlank()) flowOf(emptyList()) else dao.observeUserDeposits(uid)
    }

    @OptIn(ExperimentalCoroutinesApi::class)
    val currentUserWithdrawalsFlow: Flow<List<WithdrawalRequestEntity>> = sessionPrefs.activeUserIdFlow.flatMapLatest { uid ->
        if (uid.isNullOrBlank()) flowOf(emptyList()) else dao.observeUserWithdrawals(uid)
    }

    @OptIn(ExperimentalCoroutinesApi::class)
    val currentUserReferralsFlow: Flow<List<ReferralRecordEntity>> = sessionPrefs.activeUserIdFlow.flatMapLatest { uid ->
        if (uid.isNullOrBlank()) flowOf(emptyList()) else dao.observeUserReferrals(uid)
    }

    @OptIn(ExperimentalCoroutinesApi::class)
    val currentUserNotificationsFlow: Flow<List<NotificationEntity>> = sessionPrefs.activeUserIdFlow.flatMapLatest { uid ->
        if (uid.isNullOrBlank()) flowOf(emptyList()) else dao.observeUserNotifications(uid)
    }

    @OptIn(ExperimentalCoroutinesApi::class)
    val currentUserSupportTicketsFlow: Flow<List<SupportTicketEntity>> = sessionPrefs.activeUserIdFlow.flatMapLatest { uid ->
        if (uid.isNullOrBlank()) flowOf(emptyList()) else dao.observeUserSupportTickets(uid)
    }

    val allMachinesFlow: Flow<List<MachinePackageEntity>> = dao.observeAllMachines()
    val platformConfigFlow: Flow<PlatformConfigEntity?> = dao.observePlatformConfig()
    val activeAnnouncementsFlow: Flow<List<AnnouncementEntity>> = dao.observeActiveAnnouncements()

    // Admin streams
    val allUsersFlow: Flow<List<UserEntity>> = dao.observeAllUsers()
    val allUserMachinesFlow: Flow<List<UserMachineEntity>> = dao.observeAllUserMachines()
    val allTransactionsFlow: Flow<List<WalletTransactionEntity>> = dao.observeAllTransactions()
    val allDepositsFlow: Flow<List<DepositRequestEntity>> = dao.observeAllDeposits()
    val allWithdrawalsFlow: Flow<List<WithdrawalRequestEntity>> = dao.observeAllWithdrawals()
    val allReferralsFlow: Flow<List<ReferralRecordEntity>> = dao.observeAllReferrals()
    val allSupportTicketsFlow: Flow<List<SupportTicketEntity>> = dao.observeAllSupportTickets()
    val allAnnouncementsFlow: Flow<List<AnnouncementEntity>> = dao.observeAllAnnouncements()
    val auditLogsFlow: Flow<List<AuditLogEntity>> = dao.observeAuditLogs()
    val adminCountFlow: Flow<Int> = dao.observeAdminCount()

    @OptIn(ExperimentalCoroutinesApi::class)
    val currentAdminFlow: Flow<AdminAccountEntity?> = sessionPrefs.activeAdminIdFlow.flatMapLatest { adminId ->
        if (adminId.isNullOrBlank()) flowOf(null) else dao.observeAdmins().flatMapLatest { admins ->
            flowOf(admins.firstOrNull { it.id == adminId && it.isActive })
        }
    }

    suspend fun ensureInitialized() {
        db.ensureSeeded()
    }

    suspend fun loginDemoMember(): Result<UserEntity> {
        db.ensureSeeded()
        val demo = dao.getUserById(SeedData.DEMO_USER_ID)
            ?: return Result.failure(IllegalStateException("Demo member profile unavailable."))
        sessionPrefs.setActiveUserId(demo.id)
        return Result.success(demo)
    }

    suspend fun registerUser(
        fullName: String,
        rawPhone: String,
        email: String,
        password: String,
        referralCodeInput: String?
    ): Result<UserEntity> {
        db.ensureSeeded()
        val trimmedName = fullName.trim()
        if (trimmedName.length < 3) {
            return Result.failure(IllegalArgumentException("Enter your full legal name (at least 3 characters)."))
        }
        val normalizedPhone = SecurityUtils.normalizeKenyanPhone(rawPhone)
            ?: return Result.failure(IllegalArgumentException("Enter a valid Kenyan phone number (e.g., 0712345678 or +254712345678)."))
        val cleanEmail = email.trim().lowercase()
        if (!SecurityUtils.isValidEmail(cleanEmail)) {
            return Result.failure(IllegalArgumentException("Enter a valid email address."))
        }
        if (password.length < 8) {
            return Result.failure(IllegalArgumentException("Password must be at least 8 characters long."))
        }
        if (dao.getUserByEmail(cleanEmail) != null) {
            return Result.failure(IllegalStateException("An account with this email already exists."))
        }
        if (dao.getUserByPhone(normalizedPhone) != null) {
            return Result.failure(IllegalStateException("An account with this Kenyan phone number already exists."))
        }

        val cleanReferralCode = referralCodeInput?.trim()?.uppercase()?.takeIf { it.isNotEmpty() }
        val referrer = if (cleanReferralCode != null) {
            dao.getUserByReferralCode(cleanReferralCode)
                ?: return Result.failure(IllegalArgumentException("Referral code '$cleanReferralCode' was not found."))
        } else {
            null
        }

        val salt = SecurityUtils.generateSaltBase64()
        val passwordHash = SecurityUtils.hashPassword(password, salt)
        val newUserId = SecurityUtils.generateId("USR")
        val memberId = SecurityUtils.generateMemberId()
        val myReferralCode = SecurityUtils.generateReferralCode(trimmedName)

        val newUser = UserEntity(
            id = newUserId,
            memberId = memberId,
            fullName = trimmedName,
            phoneNumber = normalizedPhone,
            email = cleanEmail,
            passwordHash = passwordHash,
            passwordSalt = salt,
            verificationStatus = AccountVerificationStatus.UNVERIFIED.name,
            mpesaNumber = normalizedPhone,
            availableBalanceKes = 0.0,
            referralCode = myReferralCode,
            referredByCode = referrer?.referralCode
        )

        db.withTransaction {
            dao.upsertUser(newUser)
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = newUserId,
                    title = "Welcome to Machinax (Demo Mode)",
                    message = "Member ID $memberId created. Complete account verification in Profile before requesting payouts.",
                    category = "ONBOARDING"
                )
            )
            appendAuditLog(
                actorId = newUserId,
                actorRole = "MEMBER",
                action = "USER_REGISTERED",
                targetEntity = newUserId,
                details = "Registered $memberId (${SecurityUtils.maskPhone(normalizedPhone)})"
            )

            // Credit referral bonus ONLY from Approved Marketing Budget (never from new member deposits)
            if (referrer != null && !referrer.isSuspended) {
                val config = dao.getPlatformConfig() ?: SeedData.initialPlatformConfig()
                val remainingBudget = config.marketingBudgetKes - config.marketingBudgetSpentKes
                val bonus = config.referralBonusKes
                if (remainingBudget >= bonus && bonus > 0.0) {
                    val updatedReferrer = referrer.copy(
                        availableBalanceKes = referrer.availableBalanceKes + bonus,
                        referralBonusEarnedKes = referrer.referralBonusEarnedKes + bonus
                    )
                    dao.upsertUser(updatedReferrer)
                    dao.upsertPlatformConfig(
                        config.copy(marketingBudgetSpentKes = config.marketingBudgetSpentKes + bonus)
                    )
                    val refRecord = ReferralRecordEntity(
                        id = SecurityUtils.generateId("REF"),
                        referrerUserId = referrer.id,
                        referredUserId = newUserId,
                        referredMemberName = trimmedName,
                        referredMemberId = memberId,
                        referralCode = referrer.referralCode,
                        bonusAmountKes = bonus,
                        budgetSource = "Approved Marketing Budget (Never Member Deposits)"
                    )
                    dao.insertReferral(refRecord)
                    val txId = SecurityUtils.generateId("TX")
                    val refCode = SecurityUtils.generateId("MKT")
                    dao.insertTransaction(
                        WalletTransactionEntity(
                            id = txId,
                            userId = referrer.id,
                            type = TransactionType.REFERRAL_MARKETING_BONUS.name,
                            amountKes = bonus,
                            balanceAfterKes = updatedReferrer.availableBalanceKes,
                            status = TransactionStatus.VERIFIED.name,
                            referenceCode = refCode,
                            description = "Approved Marketing Budget bonus for referring $trimmedName ($memberId)",
                            isSimulated = config.isDemoMode,
                            immutableHash = SecurityUtils.sha256("$txId|${referrer.id}|$bonus|$refCode")
                        )
                    )
                    dao.insertNotification(
                        NotificationEntity(
                            id = SecurityUtils.generateId("NTF"),
                            userId = referrer.id,
                            title = "Marketing Referral Bonus Credited",
                            message = "${SecurityUtils.formatKes(bonus)} credited from Approved Marketing Budget for referring $trimmedName.",
                            category = "REFERRAL"
                        )
                    )
                }
            }
        }

        sessionPrefs.setActiveUserId(newUser.id)
        return Result.success(newUser)
    }

    suspend fun loginUser(emailOrPhone: String, password: String): Result<UserEntity> {
        db.ensureSeeded()
        val input = emailOrPhone.trim()
        if (input.isEmpty() || password.isEmpty()) {
            return Result.failure(IllegalArgumentException("Enter your email/phone and password."))
        }
        val normalizedPhone = SecurityUtils.normalizeKenyanPhone(input)
        val user = if (normalizedPhone != null) {
            dao.getUserByPhone(normalizedPhone)
        } else {
            dao.getUserByEmail(input)
        } ?: return Result.failure(IllegalArgumentException("Invalid credentials. Account not found."))

        if (!SecurityUtils.verifyPassword(password, user.passwordSalt, user.passwordHash)) {
            return Result.failure(IllegalArgumentException("Invalid credentials. Please check your password."))
        }
        if (user.isSuspended) {
            return Result.failure(IllegalStateException("Account suspended: ${user.suspensionReason.ifBlank { "Contact Machinax compliance." }}"))
        }

        sessionPrefs.setActiveUserId(user.id)
        return Result.success(user)
    }

    suspend fun recoverPassword(email: String, rawPhone: String, newPassword: String): Result<Unit> {
        db.ensureSeeded()
        val cleanEmail = email.trim().lowercase()
        val normalizedPhone = SecurityUtils.normalizeKenyanPhone(rawPhone)
            ?: return Result.failure(IllegalArgumentException("Enter your registered Kenyan phone number."))
        if (newPassword.length < 8) {
            return Result.failure(IllegalArgumentException("New password must be at least 8 characters."))
        }
        val user = dao.getUserByEmail(cleanEmail)
            ?: return Result.failure(IllegalArgumentException("No account matched that email and phone pair."))
        if (user.phoneNumber != normalizedPhone) {
            return Result.failure(IllegalArgumentException("Phone number does not match the registered account."))
        }
        val newSalt = SecurityUtils.generateSaltBase64()
        val newHash = SecurityUtils.hashPassword(newPassword, newSalt)
        db.withTransaction {
            dao.upsertUser(user.copy(passwordHash = newHash, passwordSalt = newSalt))
            appendAuditLog(
                actorId = user.id,
                actorRole = "MEMBER",
                action = "PASSWORD_RECOVERED",
                targetEntity = user.id,
                details = "Password reset completed for ${user.memberId}"
            )
        }
        return Result.success(Unit)
    }

    suspend fun changePassword(userId: String, currentPassword: String, newPassword: String): Result<Unit> {
        val user = dao.getUserById(userId) ?: return Result.failure(IllegalStateException("User not found."))
        if (!SecurityUtils.verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
            return Result.failure(IllegalArgumentException("Current password is incorrect."))
        }
        if (newPassword.length < 8) {
            return Result.failure(IllegalArgumentException("New password must be at least 8 characters."))
        }
        val salt = SecurityUtils.generateSaltBase64()
        val hash = SecurityUtils.hashPassword(newPassword, salt)
        db.withTransaction {
            dao.upsertUser(user.copy(passwordHash = hash, passwordSalt = salt))
            appendAuditLog(user.id, "MEMBER", "PASSWORD_CHANGED", user.id, "Member updated password")
        }
        return Result.success(Unit)
    }

    suspend fun submitVerification(userId: String, nationalIdLast4: String, otpVerified: Boolean): Result<Unit> {
        val user = dao.getUserById(userId) ?: return Result.failure(IllegalStateException("User not found."))
        val trimmedId = nationalIdLast4.trim()
        if (trimmedId.length < 4) {
            return Result.failure(IllegalArgumentException("Enter a valid National ID / Passport reference (min 4 chars)."))
        }
        if (!otpVerified) {
            return Result.failure(IllegalArgumentException("Confirm the Demo OTP verification step first."))
        }
        val status = AccountVerificationStatus.VERIFIED.name
        db.withTransaction {
            dao.upsertUser(
                user.copy(
                    verificationStatus = status,
                    kycDocumentRef = "KE-DOC-${trimmedId.take(6)}"
                )
            )
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = user.id,
                    title = "Account Verification Approved",
                    message = "Your Demo KYC and Kenyan phone verification for ${user.memberId} is now Verified.",
                    category = "VERIFICATION"
                )
            )
            appendAuditLog(user.id, "MEMBER", "ACCOUNT_VERIFIED", user.id, "Demo KYC verification completed")
        }
        return Result.success(Unit)
    }

    suspend fun updateMpesaNumber(userId: String, rawPhone: String): Result<Unit> {
        val user = dao.getUserById(userId) ?: return Result.failure(IllegalStateException("User not found."))
        val normalized = SecurityUtils.normalizeKenyanPhone(rawPhone)
            ?: return Result.failure(IllegalArgumentException("Enter a valid Kenyan M-Pesa number (07XX or 01XX)."))
        db.withTransaction {
            dao.upsertUser(user.copy(mpesaNumber = normalized))
            appendAuditLog(user.id, "MEMBER", "MPESA_NUMBER_UPDATED", user.id, "Updated registered M-Pesa number to ${SecurityUtils.maskPhone(normalized)}")
        }
        return Result.success(Unit)
    }

    suspend fun logoutMember() {
        sessionPrefs.setActiveUserId(null)
    }

    // Machine Purchase (Atomic Room Transaction)
    suspend fun purchaseMachine(userId: String, machineId: String): Result<UserMachineEntity> {
        return db.withTransaction {
            val user = dao.getUserById(userId)
                ?: return@withTransaction Result.failure(IllegalStateException("Member account not found."))
            if (user.isSuspended) {
                return@withTransaction Result.failure(IllegalStateException("Account is suspended. Purchases disabled."))
            }
            val machine = dao.getMachineById(machineId)
                ?: return@withTransaction Result.failure(IllegalStateException("Machine package not found."))
            if (!machine.isActive) {
                return@withTransaction Result.failure(IllegalStateException("This machine package is currently paused by Admin."))
            }
            if (machine.availableUnits <= 0) {
                return@withTransaction Result.failure(IllegalStateException("No available units remaining for ${machine.name}."))
            }
            if (user.availableBalanceKes < machine.purchasePriceKes) {
                return@withTransaction Result.failure(
                    IllegalStateException(
                        "Insufficient available wallet balance. Need ${SecurityUtils.formatKes(machine.purchasePriceKes)}, have ${SecurityUtils.formatKes(user.availableBalanceKes)}."
                    )
                )
            }

            val config = dao.getPlatformConfig() ?: SeedData.initialPlatformConfig()
            val newBalance = user.availableBalanceKes - machine.purchasePriceKes
            val contractRef = SecurityUtils.generateId("CNT")
            val userMachine = UserMachineEntity(
                id = SecurityUtils.generateId("UM"),
                userId = user.id,
                machineId = machine.id,
                machineName = machine.name,
                category = machine.category,
                visualType = machine.visualType,
                purchasePriceKes = machine.purchasePriceKes,
                durationDays = machine.durationDays,
                estimatedTotalPayoutKes = machine.estimatedTotalPayoutKes,
                projectedDailyDistributionKes = machine.projectedDailyDistributionKes,
                actualDistributedKes = 0.0,
                daysPaid = 0,
                contractReference = contractRef
            )

            dao.upsertUser(
                user.copy(
                    availableBalanceKes = newBalance,
                    totalInvestedKes = user.totalInvestedKes + machine.purchasePriceKes
                )
            )
            dao.upsertMachine(
                machine.copy(
                    availableUnits = machine.availableUnits - 1,
                    totalSoldUnits = machine.totalSoldUnits + 1
                )
            )
            dao.upsertUserMachine(userMachine)

            val txId = SecurityUtils.generateId("TX")
            dao.insertTransaction(
                WalletTransactionEntity(
                    id = txId,
                    userId = user.id,
                    type = TransactionType.MACHINE_PURCHASE.name,
                    amountKes = machine.purchasePriceKes,
                    balanceAfterKes = newBalance,
                    status = TransactionStatus.COMPLETED.name,
                    referenceCode = contractRef,
                    description = "Purchased ${machine.name} (${machine.durationDays}-day revenue-share contract)",
                    isSimulated = config.isDemoMode,
                    immutableHash = SecurityUtils.sha256("$txId|${user.id}|${machine.purchasePriceKes}|$contractRef")
                )
            )
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = user.id,
                    title = "Machine Contract Activated",
                    message = "${machine.name} ($contractRef) is now active for ${machine.durationDays} days. Distributions depend on verified business revenue.",
                    category = "MACHINE"
                )
            )
            appendAuditLog(
                actorId = user.id,
                actorRole = "MEMBER",
                action = "MACHINE_PURCHASED",
                targetEntity = userMachine.id,
                details = "Purchased ${machine.code} for ${SecurityUtils.formatKes(machine.purchasePriceKes)} ($contractRef)"
            )
            Result.success(userMachine)
        }
    }

    // M-Pesa Daraja Deposit Flow (Never fakes instant success without verification)
    suspend fun initiateMpesaDeposit(userId: String, amountKes: Double, rawPhone: String): Result<DepositRequestEntity> {
        if (amountKes < 100.0 || amountKes > 150_000.0) {
            return Result.failure(IllegalArgumentException("Deposit amount must be between KSh 100 and KSh 150,000."))
        }
        val normalizedPhone = SecurityUtils.normalizeKenyanPhone(rawPhone)
            ?: return Result.failure(IllegalArgumentException("Enter a valid Kenyan Safaricom M-Pesa phone number."))
        val user = dao.getUserById(userId) ?: return Result.failure(IllegalStateException("User not found."))
        if (user.isSuspended) {
            return Result.failure(IllegalStateException("Suspended accounts cannot initiate deposits."))
        }
        val config = dao.getPlatformConfig() ?: SeedData.initialPlatformConfig()
        val deposit = DepositRequestEntity(
            id = SecurityUtils.generateId("DEP"),
            userId = user.id,
            userName = user.fullName,
            mpesaPhone = normalizedPhone,
            amountKes = amountKes,
            checkoutRequestId = "ws_CO_DEMO_${System.currentTimeMillis().toString().takeLast(8)}",
            merchantRequestId = "29115-${(10000000..99999999).random()}-1",
            status = DepositStatus.STK_PUSH_SENT.name,
            isSimulated = config.isDemoMode
        )
        db.withTransaction {
            dao.upsertDeposit(deposit)
            appendAuditLog(
                actorId = user.id,
                actorRole = "MEMBER",
                action = "DARAJA_STK_INITIATED",
                targetEntity = deposit.id,
                details = "STK Push initiated for ${SecurityUtils.formatKes(amountKes)} to ${SecurityUtils.maskPhone(normalizedPhone)} (awaiting callback)"
            )
        }
        return Result.success(deposit)
    }

    suspend fun simulateDarajaCallback(depositId: String): Result<DepositRequestEntity> {
        return db.withTransaction {
            val deposit = dao.getDepositById(depositId)
                ?: return@withTransaction Result.failure(IllegalStateException("Deposit request not found."))
            if (deposit.status != DepositStatus.STK_PUSH_SENT.name) {
                return@withTransaction Result.failure(IllegalStateException("Deposit is not awaiting callback."))
            }
            val receipt = "SIM-DAR-${(100000..999999).random()}"
            val payload = """{"Body":{"stkCallback":{"CheckoutRequestID":"${deposit.checkoutRequestId}","ResultCode":0,"ResultDesc":"The service request is processed successfully.","MpesaReceiptNumber":"$receipt","Amount":${deposit.amountKes.toInt()}}}}"""
            val updated = deposit.copy(
                status = DepositStatus.CALLBACK_RECEIVED.name,
                mpesaReceiptNumber = receipt,
                callbackPayloadJson = payload
            )
            dao.upsertDeposit(updated)
            appendAuditLog(
                actorId = "DARAJA_WEBHOOK",
                actorRole = "PAYMENT_GATEWAY",
                action = "MPESA_CALLBACK_RECEIVED",
                targetEntity = deposit.id,
                details = "Callback received ($receipt). Pending server/admin verification before wallet credit."
            )
            Result.success(updated)
        }
    }

    suspend fun verifyAndCreditDeposit(depositId: String, verifierActor: String): Result<Unit> {
        return db.withTransaction {
            val deposit = dao.getDepositById(depositId)
                ?: return@withTransaction Result.failure(IllegalStateException("Deposit record not found."))
            if (deposit.status == DepositStatus.VERIFIED_CREDITED.name) {
                return@withTransaction Result.failure(IllegalStateException("Deposit already verified & credited (double-credit blocked)."))
            }
            if (deposit.status != DepositStatus.CALLBACK_RECEIVED.name) {
                return@withTransaction Result.failure(IllegalStateException("Cannot credit deposit before verified Daraja callback is received."))
            }
            val user = dao.getUserById(deposit.userId)
                ?: return@withTransaction Result.failure(IllegalStateException("Member not found."))
            val config = dao.getPlatformConfig() ?: SeedData.initialPlatformConfig()
            val newBalance = user.availableBalanceKes + deposit.amountKes

            dao.upsertDeposit(
                deposit.copy(
                    status = DepositStatus.VERIFIED_CREDITED.name,
                    verifiedAt = System.currentTimeMillis(),
                    verifiedByAdmin = verifierActor
                )
            )
            dao.upsertUser(
                user.copy(
                    availableBalanceKes = newBalance,
                    verifiedDepositsKes = user.verifiedDepositsKes + deposit.amountKes
                )
            )
            val txId = SecurityUtils.generateId("TX")
            dao.insertTransaction(
                WalletTransactionEntity(
                    id = txId,
                    userId = user.id,
                    type = TransactionType.DEPOSIT.name,
                    amountKes = deposit.amountKes,
                    balanceAfterKes = newBalance,
                    status = TransactionStatus.VERIFIED.name,
                    referenceCode = deposit.mpesaReceiptNumber.ifBlank { deposit.checkoutRequestId },
                    description = "Verified M-Pesa Daraja deposit (${if (config.isDemoMode) "Demo Mode" else "Live"})",
                    isSimulated = config.isDemoMode,
                    immutableHash = SecurityUtils.sha256("$txId|${user.id}|${deposit.amountKes}|${deposit.mpesaReceiptNumber}")
                )
            )
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = user.id,
                    title = "M-Pesa Deposit Verified",
                    message = "${SecurityUtils.formatKes(deposit.amountKes)} (${deposit.mpesaReceiptNumber}) verified and credited to your wallet.",
                    category = "WALLET"
                )
            )
            appendAuditLog(
                actorId = verifierActor,
                actorRole = "FINANCE_RECONCILER",
                action = "DEPOSIT_VERIFIED_CREDITED",
                targetEntity = deposit.id,
                details = "Reconciled ${SecurityUtils.formatKes(deposit.amountKes)} (${deposit.mpesaReceiptNumber}) for ${user.memberId}"
            )
            Result.success(Unit)
        }
    }

    suspend fun failMpesaDeposit(depositId: String, reason: String): Result<Unit> {
        return db.withTransaction {
            val deposit = dao.getDepositById(depositId)
                ?: return@withTransaction Result.failure(IllegalStateException("Deposit not found."))
            if (deposit.status == DepositStatus.VERIFIED_CREDITED.name) {
                return@withTransaction Result.failure(IllegalStateException("Already credited deposits cannot be marked failed."))
            }
            dao.upsertDeposit(
                deposit.copy(
                    status = DepositStatus.FAILED.name,
                    failureReason = reason.ifBlank { "Cancelled or timed out at M-Pesa prompt" }
                )
            )
            appendAuditLog("SYSTEM", "PAYMENT_GATEWAY", "DEPOSIT_FAILED", deposit.id, reason)
            Result.success(Unit)
        }
    }

    // Withdrawals (Min KSh 250, Platform Daily Max KSh 350,000, Duplicate Request Prevention)
    suspend fun requestWithdrawal(
        userId: String,
        amountKes: Double,
        rawMpesaPhone: String,
        idempotencyKey: String
    ): Result<WithdrawalRequestEntity> {
        return db.withTransaction {
            val config = dao.getPlatformConfig() ?: SeedData.initialPlatformConfig()
            val user = dao.getUserById(userId)
                ?: return@withTransaction Result.failure(IllegalStateException("Member account not found."))
            if (user.isSuspended) {
                return@withTransaction Result.failure(IllegalStateException("Account suspended. Withdrawals are locked."))
            }
            if (user.verificationStatus != AccountVerificationStatus.VERIFIED.name) {
                return@withTransaction Result.failure(IllegalStateException("Complete account verification in Profile before withdrawing."))
            }
            val normalizedPhone = SecurityUtils.normalizeKenyanPhone(rawMpesaPhone)
                ?: return@withTransaction Result.failure(IllegalArgumentException("Enter a valid Kenyan M-Pesa number."))
            if (normalizedPhone != user.mpesaNumber) {
                return@withTransaction Result.failure(
                    IllegalArgumentException("Withdrawals can only go to your registered M-Pesa number (${SecurityUtils.maskPhone(user.mpesaNumber)}).")
                )
            }
            if (amountKes < config.minWithdrawalKes) {
                return@withTransaction Result.failure(
                    IllegalArgumentException("Minimum withdrawal is ${SecurityUtils.formatKesCompact(config.minWithdrawalKes)}.")
                )
            }
            if (amountKes > user.availableBalanceKes) {
                return@withTransaction Result.failure(
                    IllegalArgumentException("Insufficient available balance (${SecurityUtils.formatKes(user.availableBalanceKes)}).")
                )
            }
            if (dao.countWithdrawalsByIdempotencyKey(idempotencyKey) > 0) {
                return@withTransaction Result.failure(IllegalStateException("Duplicate submission prevented."))
            }
            if (dao.countActiveWithdrawalsForUser(userId) > 0) {
                return@withTransaction Result.failure(
                    IllegalStateException("You already have an active withdrawal request pending processing. Duplicate requests are blocked.")
                )
            }
            val dayStart = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, 0)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }.timeInMillis
            val usedToday = dao.sumPlatformWithdrawalsSince(dayStart)
            if (usedToday + amountKes > config.maxPlatformDailyWithdrawalKes) {
                return@withTransaction Result.failure(
                    IllegalStateException("Platform daily withdrawal limit (${SecurityUtils.formatKesCompact(config.maxPlatformDailyWithdrawalKes)}) reached for today.")
                )
            }

            val newAvail = user.availableBalanceKes - amountKes
            val newPending = user.pendingBalanceKes + amountKes
            val wd = WithdrawalRequestEntity(
                id = SecurityUtils.generateId("WD"),
                userId = user.id,
                userName = user.fullName,
                mpesaPhone = normalizedPhone,
                amountKes = amountKes,
                status = WithdrawalStatus.PENDING_APPROVAL.name,
                idempotencyKey = idempotencyKey,
                scheduledWindow = "${config.withdrawalDayOne} & ${config.withdrawalDayTwo} Payout Window",
                isSimulated = config.isDemoMode
            )

            dao.upsertUser(user.copy(availableBalanceKes = newAvail, pendingBalanceKes = newPending))
            dao.upsertWithdrawal(wd)

            val txId = SecurityUtils.generateId("TX")
            dao.insertTransaction(
                WalletTransactionEntity(
                    id = txId,
                    userId = user.id,
                    type = TransactionType.WITHDRAWAL_REQUEST.name,
                    amountKes = amountKes,
                    balanceAfterKes = newAvail,
                    status = TransactionStatus.PENDING.name,
                    referenceCode = wd.id,
                    description = "Withdrawal queued for ${config.withdrawalDayOne}/${config.withdrawalDayTwo} processing",
                    isSimulated = config.isDemoMode,
                    immutableHash = SecurityUtils.sha256("$txId|${user.id}|$amountKes|${wd.id}")
                )
            )
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = user.id,
                    title = "Withdrawal Request Submitted",
                    message = "${SecurityUtils.formatKes(amountKes)} placed in pending payout queue (${config.withdrawalDayOne} & ${config.withdrawalDayTwo} schedule).",
                    category = "PAYOUT"
                )
            )
            appendAuditLog(
                actorId = user.id,
                actorRole = "MEMBER",
                action = "WITHDRAWAL_REQUESTED",
                targetEntity = wd.id,
                details = "Requested ${SecurityUtils.formatKes(amountKes)} to ${SecurityUtils.maskPhone(normalizedPhone)}"
            )
            Result.success(wd)
        }
    }

    // Admin Auth & Role Management
    suspend fun claimFirstAdminAccount(
        fullName: String,
        email: String,
        password: String
    ): Result<AdminAccountEntity> {
        db.ensureSeeded()
        if (dao.getAdminCount() > 0) {
            return Result.failure(IllegalStateException("An admin account is already configured. Sign in with your admin credentials."))
        }
        val cleanEmail = email.trim().lowercase()
        if (!SecurityUtils.isValidEmail(cleanEmail)) {
            return Result.failure(IllegalArgumentException("Enter a valid admin email address."))
        }
        if (fullName.trim().length < 3) {
            return Result.failure(IllegalArgumentException("Enter admin full name."))
        }
        if (password.length < 8) {
            return Result.failure(IllegalArgumentException("Admin password must be at least 8 characters."))
        }
        val salt = SecurityUtils.generateSaltBase64()
        val hash = SecurityUtils.hashPassword(password, salt)
        val admin = AdminAccountEntity(
            id = SecurityUtils.generateId("ADM"),
            email = cleanEmail,
            fullName = fullName.trim(),
            role = AdminRole.SUPER_ADMIN.name,
            passwordHash = hash,
            passwordSalt = salt
        )
        db.withTransaction {
            dao.upsertAdmin(admin)
            appendAuditLog(admin.id, AdminRole.SUPER_ADMIN.name, "ADMIN_CLAIMED", admin.id, "First-run Super Admin claimed: $cleanEmail")
        }
        sessionPrefs.setActiveAdminId(admin.id)
        return Result.success(admin)
    }

    suspend fun loginAdmin(email: String, password: String): Result<AdminAccountEntity> {
        db.ensureSeeded()
        val cleanEmail = email.trim().lowercase()
        val admin = dao.getAdminByEmail(cleanEmail)
            ?: return Result.failure(IllegalArgumentException("Admin account not found."))
        if (!admin.isActive) {
            return Result.failure(IllegalStateException("This admin account is deactivated."))
        }
        if (!SecurityUtils.verifyPassword(password, admin.passwordSalt, admin.passwordHash)) {
            return Result.failure(IllegalArgumentException("Invalid admin credentials."))
        }
        sessionPrefs.setActiveAdminId(admin.id)
        return Result.success(admin)
    }

    suspend fun createSecondaryAdmin(
        actingAdmin: AdminAccountEntity,
        fullName: String,
        email: String,
        role: AdminRole,
        password: String
    ): Result<AdminAccountEntity> {
        if (actingAdmin.role != AdminRole.SUPER_ADMIN.name) {
            return Result.failure(IllegalStateException("Only Super Admin can provision additional admin roles."))
        }
        val cleanEmail = email.trim().lowercase()
        if (!SecurityUtils.isValidEmail(cleanEmail)) {
            return Result.failure(IllegalArgumentException("Invalid email address."))
        }
        if (dao.getAdminByEmail(cleanEmail) != null) {
            return Result.failure(IllegalStateException("Admin email already exists."))
        }
        if (password.length < 8) {
            return Result.failure(IllegalArgumentException("Password must be at least 8 characters."))
        }
        val salt = SecurityUtils.generateSaltBase64()
        val hash = SecurityUtils.hashPassword(password, salt)
        val admin = AdminAccountEntity(
            id = SecurityUtils.generateId("ADM"),
            email = cleanEmail,
            fullName = fullName.trim(),
            role = role.name,
            passwordHash = hash,
            passwordSalt = salt
        )
        db.withTransaction {
            dao.upsertAdmin(admin)
            appendAuditLog(actingAdmin.id, actingAdmin.role, "ADMIN_ROLE_CREATED", admin.id, "Created ${role.label} for $cleanEmail")
        }
        return Result.success(admin)
    }

    suspend fun logoutAdmin() {
        sessionPrefs.setActiveAdminId(null)
    }

    // Admin Financial & Operations Actions
    suspend fun approveWithdrawal(admin: AdminAccountEntity, withdrawalId: String): Result<Unit> {
        if (!canManageFinance(admin)) {
            return Result.failure(IllegalStateException("Role ${admin.role} lacks Finance permissions."))
        }
        return db.withTransaction {
            val wd = dao.getWithdrawalById(withdrawalId)
                ?: return@withTransaction Result.failure(IllegalStateException("Withdrawal request not found."))
            if (wd.status != WithdrawalStatus.PENDING_APPROVAL.name) {
                return@withTransaction Result.failure(IllegalStateException("Only pending requests can be approved."))
            }
            dao.upsertWithdrawal(
                wd.copy(
                    status = WithdrawalStatus.APPROVED.name,
                    adminNote = "Approved for scheduled M-Pesa B2C batch",
                    processedAt = System.currentTimeMillis(),
                    processedByAdmin = admin.email
                )
            )
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = wd.userId,
                    title = "Withdrawal Approved",
                    message = "Your ${SecurityUtils.formatKes(wd.amountKes)} withdrawal is approved and queued for M-Pesa disbursement.",
                    category = "PAYOUT"
                )
            )
            appendAuditLog(admin.id, admin.role, "WITHDRAWAL_APPROVED", wd.id, "Approved ${SecurityUtils.formatKes(wd.amountKes)} for ${wd.userName}")
            Result.success(Unit)
        }
    }

    suspend fun rejectWithdrawal(admin: AdminAccountEntity, withdrawalId: String, reason: String): Result<Unit> {
        if (!canManageFinance(admin)) {
            return Result.failure(IllegalStateException("Role ${admin.role} lacks Finance permissions."))
        }
        val cleanReason = reason.trim()
        if (cleanReason.length < 4) {
            return Result.failure(IllegalArgumentException("Provide a clear rejection reason for the audit log."))
        }
        return db.withTransaction {
            val wd = dao.getWithdrawalById(withdrawalId)
                ?: return@withTransaction Result.failure(IllegalStateException("Withdrawal not found."))
            if (wd.status == WithdrawalStatus.PAID.name || wd.status == WithdrawalStatus.REJECTED.name) {
                return@withTransaction Result.failure(IllegalStateException("Cannot reject an already finalized withdrawal."))
            }
            val user = dao.getUserById(wd.userId)
                ?: return@withTransaction Result.failure(IllegalStateException("Member not found."))
            val config = dao.getPlatformConfig() ?: SeedData.initialPlatformConfig()
            val newAvail = user.availableBalanceKes + wd.amountKes
            val newPending = (user.pendingBalanceKes - wd.amountKes).coerceAtLeast(0.0)

            dao.upsertUser(user.copy(availableBalanceKes = newAvail, pendingBalanceKes = newPending))
            dao.upsertWithdrawal(
                wd.copy(
                    status = WithdrawalStatus.REJECTED.name,
                    rejectionReason = cleanReason,
                    processedAt = System.currentTimeMillis(),
                    processedByAdmin = admin.email
                )
            )
            val txId = SecurityUtils.generateId("TX")
            dao.insertTransaction(
                WalletTransactionEntity(
                    id = txId,
                    userId = user.id,
                    type = TransactionType.WITHDRAWAL_REFUND.name,
                    amountKes = wd.amountKes,
                    balanceAfterKes = newAvail,
                    status = TransactionStatus.COMPLETED.name,
                    referenceCode = wd.id,
                    description = "Withdrawal rejected ($cleanReason) — funds returned to available balance",
                    isSimulated = config.isDemoMode,
                    immutableHash = SecurityUtils.sha256("$txId|${user.id}|${wd.amountKes}|REFUND")
                )
            )
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = user.id,
                    title = "Withdrawal Rejected & Refunded",
                    message = "${SecurityUtils.formatKes(wd.amountKes)} returned to available balance. Reason: $cleanReason",
                    category = "PAYOUT"
                )
            )
            appendAuditLog(admin.id, admin.role, "WITHDRAWAL_REJECTED", wd.id, "Rejected ${wd.id}: $cleanReason")
            Result.success(Unit)
        }
    }

    suspend fun markWithdrawalPaid(admin: AdminAccountEntity, withdrawalId: String, b2cReceipt: String): Result<Unit> {
        if (!canManageFinance(admin)) {
            return Result.failure(IllegalStateException("Role ${admin.role} lacks Finance permissions."))
        }
        val cleanReceipt = b2cReceipt.trim().uppercase()
        if (cleanReceipt.length < 5) {
            return Result.failure(IllegalArgumentException("Enter a valid M-Pesa B2C reference code."))
        }
        return db.withTransaction {
            val wd = dao.getWithdrawalById(withdrawalId)
                ?: return@withTransaction Result.failure(IllegalStateException("Withdrawal not found."))
            if (wd.status == WithdrawalStatus.PAID.name) {
                return@withTransaction Result.failure(IllegalStateException("Double payment prevented: already marked PAID."))
            }
            if (wd.status != WithdrawalStatus.APPROVED.name) {
                return@withTransaction Result.failure(IllegalStateException("Withdrawal must be APPROVED before marking as PAID."))
            }
            val user = dao.getUserById(wd.userId)
                ?: return@withTransaction Result.failure(IllegalStateException("Member not found."))
            val config = dao.getPlatformConfig() ?: SeedData.initialPlatformConfig()
            val newPending = (user.pendingBalanceKes - wd.amountKes).coerceAtLeast(0.0)

            dao.upsertUser(
                user.copy(
                    pendingBalanceKes = newPending,
                    totalWithdrawalsKes = user.totalWithdrawalsKes + wd.amountKes
                )
            )
            dao.upsertWithdrawal(
                wd.copy(
                    status = WithdrawalStatus.PAID.name,
                    mpesaB2cReceipt = cleanReceipt,
                    processedAt = System.currentTimeMillis(),
                    processedByAdmin = admin.email
                )
            )
            val txId = SecurityUtils.generateId("TX")
            dao.insertTransaction(
                WalletTransactionEntity(
                    id = txId,
                    userId = user.id,
                    type = TransactionType.WITHDRAWAL_PAID.name,
                    amountKes = wd.amountKes,
                    balanceAfterKes = user.availableBalanceKes,
                    status = TransactionStatus.COMPLETED.name,
                    referenceCode = cleanReceipt,
                    description = "M-Pesa B2C payout completed to ${SecurityUtils.maskPhone(wd.mpesaPhone)}",
                    isSimulated = config.isDemoMode,
                    immutableHash = SecurityUtils.sha256("$txId|${user.id}|${wd.amountKes}|$cleanReceipt")
                )
            )
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = user.id,
                    title = "M-Pesa Payout Completed",
                    message = "${SecurityUtils.formatKes(wd.amountKes)} sent to ${SecurityUtils.maskPhone(wd.mpesaPhone)}. Receipt: $cleanReceipt",
                    category = "PAYOUT"
                )
            )
            appendAuditLog(admin.id, admin.role, "WITHDRAWAL_PAID", wd.id, "Marked ${wd.id} PAID with B2C receipt $cleanReceipt")
            Result.success(Unit)
        }
    }

    /**
     * Executes one verified revenue-sharing distribution cycle backed by net verified business revenue.
     */
    suspend fun runVerifiedDistributionCycle(admin: AdminAccountEntity): Result<String> {
        if (!canManageFinance(admin)) {
            return Result.failure(IllegalStateException("Role ${admin.role} lacks Finance permissions."))
        }
        return db.withTransaction {
            val config = dao.getPlatformConfig() ?: SeedData.initialPlatformConfig()
            val netAvailableRevenue = config.verifiedBusinessRevenueKes - config.operatingExpensesKes
            val activeContracts = dao.getActiveUserMachines()
            if (activeContracts.isEmpty()) {
                return@withTransaction Result.failure(IllegalStateException("No active machine contracts require distribution."))
            }

            val totalCyclePayout = activeContracts.sumOf { contract ->
                val remainingCap = (contract.estimatedTotalPayoutKes - contract.actualDistributedKes).coerceAtLeast(0.0)
                contract.projectedDailyDistributionKes.coerceAtMost(remainingCap)
            }

            if (netAvailableRevenue < totalCyclePayout) {
                return@withTransaction Result.failure(
                    IllegalStateException(
                        "Insufficient verified net business revenue (${SecurityUtils.formatKes(netAvailableRevenue)}) to cover ${SecurityUtils.formatKes(totalCyclePayout)}. Log verified revenue before distributing."
                    )
                )
            }

            var updatedCount = 0
            var distributedSum = 0.0
            for (contract in activeContracts) {
                val user = dao.getUserById(contract.userId) ?: continue
                if (user.isSuspended) continue

                val remainingCap = (contract.estimatedTotalPayoutKes - contract.actualDistributedKes).coerceAtLeast(0.0)
                val dailyShare = contract.projectedDailyDistributionKes.coerceAtMost(remainingCap)
                val newDaysPaid = contract.daysPaid + 1
                val completedNow = newDaysPaid >= contract.durationDays
                val newActual = contract.actualDistributedKes + dailyShare
                val newBalance = user.availableBalanceKes + dailyShare

                dao.updateUserMachine(
                    contract.copy(
                        actualDistributedKes = newActual,
                        daysPaid = newDaysPaid,
                        isCompleted = completedNow,
                        completedAt = if (completedNow) System.currentTimeMillis() else null
                    )
                )
                dao.upsertUser(
                    user.copy(
                        availableBalanceKes = newBalance,
                        totalDistributionsKes = user.totalDistributionsKes + dailyShare
                    )
                )
                val txId = SecurityUtils.generateId("TX")
                val refCode = SecurityUtils.generateId("DIST")
                dao.insertTransaction(
                    WalletTransactionEntity(
                        id = txId,
                        userId = user.id,
                        type = TransactionType.REVENUE_DISTRIBUTION.name,
                        amountKes = dailyShare,
                        balanceAfterKes = newBalance,
                        status = TransactionStatus.VERIFIED.name,
                        referenceCode = refCode,
                        description = "Verified revenue distribution (${contract.machineName} • Day $newDaysPaid/${contract.durationDays})",
                        isSimulated = config.isDemoMode,
                        immutableHash = SecurityUtils.sha256("$txId|${user.id}|$dailyShare|$refCode")
                    )
                )
                dao.insertNotification(
                    NotificationEntity(
                        id = SecurityUtils.generateId("NTF"),
                        userId = user.id,
                        title = if (completedNow) "Machine Contract Completed" else "Daily Distribution Credited",
                        message = "${SecurityUtils.formatKes(dailyShare)} credited from verified revenue for ${contract.machineName} (Day $newDaysPaid/${contract.durationDays}).",
                        category = "DISTRIBUTION"
                    )
                )
                updatedCount++
                distributedSum += dailyShare
            }

            appendAuditLog(
                actorId = admin.id,
                actorRole = admin.role,
                action = "REVENUE_CYCLE_DISTRIBUTED",
                targetEntity = "user_machines",
                details = "Distributed ${SecurityUtils.formatKes(distributedSum)} across $updatedCount active contracts from verified revenue."
            )
            Result.success("Distributed ${SecurityUtils.formatKes(distributedSum)} across $updatedCount active contracts.")
        }
    }

    suspend fun updateMachinePackage(
        admin: AdminAccountEntity,
        machine: MachinePackageEntity,
        newPriceKes: Double,
        newDurationDays: Int,
        newEstimatedPayoutKes: Double,
        newAvailableUnits: Int,
        isActive: Boolean
    ): Result<Unit> {
        if (admin.role != AdminRole.SUPER_ADMIN.name && admin.role != AdminRole.OPERATIONS_ADMIN.name) {
            return Result.failure(IllegalStateException("Role ${admin.role} lacks Machine Management permissions."))
        }
        if (newPriceKes < 100.0 || newDurationDays !in 1..60 || newEstimatedPayoutKes < newPriceKes || newAvailableUnits < 0) {
            return Result.failure(IllegalArgumentException("Invalid machine pricing, duration, or unit values."))
        }
        val daily = newEstimatedPayoutKes / newDurationDays.toDouble()
        db.withTransaction {
            dao.upsertMachine(
                machine.copy(
                    purchasePriceKes = newPriceKes,
                    durationDays = newDurationDays,
                    estimatedTotalPayoutKes = newEstimatedPayoutKes,
                    projectedDailyDistributionKes = daily,
                    availableUnits = newAvailableUnits,
                    isActive = isActive
                )
            )
            appendAuditLog(
                actorId = admin.id,
                actorRole = admin.role,
                action = "MACHINE_PACKAGE_UPDATED",
                targetEntity = machine.id,
                details = "Updated ${machine.code}: Price ${SecurityUtils.formatKesCompact(newPriceKes)}, ${newDurationDays}d, Payout ${SecurityUtils.formatKesCompact(newEstimatedPayoutKes)}, Units $newAvailableUnits"
            )
        }
        return Result.success(Unit)
    }

    suspend fun updatePlatformConfig(admin: AdminAccountEntity, config: PlatformConfigEntity): Result<Unit> {
        if (admin.role != AdminRole.SUPER_ADMIN.name && admin.role != AdminRole.FINANCE_ADMIN.name) {
            return Result.failure(IllegalStateException("Insufficient permissions to modify platform configuration."))
        }
        if (config.minWithdrawalKes < 50.0 || config.maxPlatformDailyWithdrawalKes < config.minWithdrawalKes) {
            return Result.failure(IllegalArgumentException("Withdrawal limits are invalid."))
        }
        db.withTransaction {
            dao.upsertPlatformConfig(config)
            appendAuditLog(
                actorId = admin.id,
                actorRole = admin.role,
                action = "PLATFORM_CONFIG_UPDATED",
                targetEntity = "platform_config",
                details = "Min WD ${SecurityUtils.formatKesCompact(config.minWithdrawalKes)}, Max/day ${SecurityUtils.formatKesCompact(config.maxPlatformDailyWithdrawalKes)}, Days ${config.withdrawalDayOne}/${config.withdrawalDayTwo}"
            )
        }
        return Result.success(Unit)
    }

    suspend fun toggleUserSuspension(admin: AdminAccountEntity, userId: String, suspend: Boolean, reason: String): Result<Unit> {
        val user = dao.getUserById(userId) ?: return Result.failure(IllegalStateException("User not found."))
        val cleanReason = if (suspend) reason.trim().ifBlank { "Suspended by compliance review" } else ""
        db.withTransaction {
            dao.upsertUser(user.copy(isSuspended = suspend, suspensionReason = cleanReason))
            appendAuditLog(
                actorId = admin.id,
                actorRole = admin.role,
                action = if (suspend) "USER_SUSPENDED" else "USER_REACTIVATED",
                targetEntity = user.id,
                details = "${user.memberId}: $cleanReason"
            )
        }
        return Result.success(Unit)
    }

    suspend fun adminVerifyUser(admin: AdminAccountEntity, userId: String): Result<Unit> {
        val user = dao.getUserById(userId) ?: return Result.failure(IllegalStateException("User not found."))
        db.withTransaction {
            dao.upsertUser(user.copy(verificationStatus = AccountVerificationStatus.VERIFIED.name))
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = user.id,
                    title = "Account Verified by Compliance",
                    message = "Your Machinax member account ${user.memberId} has been marked Verified.",
                    category = "VERIFICATION"
                )
            )
            appendAuditLog(admin.id, admin.role, "USER_KYC_APPROVED", user.id, "Verified ${user.memberId}")
        }
        return Result.success(Unit)
    }

    suspend fun publishAnnouncement(admin: AdminAccountEntity, title: String, body: String, severity: String): Result<Unit> {
        if (title.isBlank() || body.isBlank()) {
            return Result.failure(IllegalArgumentException("Announcement title and message are required."))
        }
        db.withTransaction {
            val ann = AnnouncementEntity(
                id = SecurityUtils.generateId("ANN"),
                title = title.trim(),
                body = body.trim(),
                severity = severity,
                isActive = true,
                createdByAdmin = admin.fullName
            )
            dao.upsertAnnouncement(ann)
            appendAuditLog(admin.id, admin.role, "ANNOUNCEMENT_PUBLISHED", ann.id, title.trim())
        }
        return Result.success(Unit)
    }

    suspend fun submitSupportTicket(userId: String, subject: String, category: String, message: String): Result<Unit> {
        val user = dao.getUserById(userId) ?: return Result.failure(IllegalStateException("User not found."))
        if (subject.trim().length < 3 || message.trim().length < 8) {
            return Result.failure(IllegalArgumentException("Enter a clear subject and description (at least 8 chars)."))
        }
        db.withTransaction {
            val ticket = SupportTicketEntity(
                id = SecurityUtils.generateId("SUP"),
                userId = user.id,
                userName = user.fullName,
                subject = subject.trim(),
                category = category,
                message = message.trim(),
                status = SupportTicketStatus.OPEN.name
            )
            dao.upsertSupportTicket(ticket)
            appendAuditLog(user.id, "MEMBER", "SUPPORT_TICKET_OPENED", ticket.id, subject.trim())
        }
        return Result.success(Unit)
    }

    suspend fun replySupportTicket(admin: AdminAccountEntity, ticket: SupportTicketEntity, reply: String, resolve: Boolean): Result<Unit> {
        if (reply.trim().isBlank()) return Result.failure(IllegalArgumentException("Reply cannot be empty."))
        db.withTransaction {
            val status = if (resolve) SupportTicketStatus.RESOLVED.name else SupportTicketStatus.IN_REVIEW.name
            dao.upsertSupportTicket(
                ticket.copy(
                    adminReply = reply.trim(),
                    status = status,
                    updatedAt = System.currentTimeMillis()
                )
            )
            dao.insertNotification(
                NotificationEntity(
                    id = SecurityUtils.generateId("NTF"),
                    userId = ticket.userId,
                    title = "Support Ticket Updated",
                    message = "Admin replied to '${ticket.subject}': ${reply.trim()}",
                    category = "SUPPORT"
                )
            )
            appendAuditLog(admin.id, admin.role, "SUPPORT_TICKET_REPLIED", ticket.id, "Status=$status")
        }
        return Result.success(Unit)
    }

    suspend fun markAllNotificationsRead(userId: String) {
        dao.markAllNotificationsRead(userId)
    }

    private fun canManageFinance(admin: AdminAccountEntity): Boolean {
        return admin.role == AdminRole.SUPER_ADMIN.name || admin.role == AdminRole.FINANCE_ADMIN.name
    }

    private suspend fun appendAuditLog(
        actorId: String,
        actorRole: String,
        action: String,
        targetEntity: String,
        details: String
    ) {
        val id = SecurityUtils.generateId("AUD")
        dao.insertAuditLog(
            AuditLogEntity(
                id = id,
                actorId = actorId,
                actorRole = actorRole,
                action = action,
                targetEntity = targetEntity,
                details = details,
                checksum = SecurityUtils.sha256("$id|$actorId|$action|$targetEntity|$details")
            )
        )
    }
}

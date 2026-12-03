package com.example.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.local.MachinaxDatabase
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
import com.example.data.model.UserEntity
import com.example.data.model.UserMachineEntity
import com.example.data.model.WalletTransactionEntity
import com.example.data.model.WithdrawalRequestEntity
import com.example.data.model.WithdrawalStatus
import com.example.data.network.DarajaIntegrationReadiness
import com.example.data.network.MpesaGatewayClient
import com.example.data.repository.MachinaxRepository
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class AdminDashboardMetrics(
    val totalRegisteredUsers: Int = 0,
    val verifiedUsers: Int = 0,
    val machineBuyers: Int = 0,
    val activeInvestmentsCount: Int = 0,
    val totalVerifiedInvestmentPaymentsKes: Double = 0.0,
    val totalMachineSalesCount: Int = 0,
    val totalMachineSalesVolumeKes: Double = 0.0,
    val pendingDepositsCount: Int = 0,
    val pendingDepositsAmountKes: Double = 0.0,
    val pendingWithdrawalsCount: Int = 0,
    val approvedWithdrawalsCount: Int = 0,
    val completedPayoutsKes: Double = 0.0,
    val verifiedBusinessRevenueKes: Double = 0.0,
    val operatingExpensesKes: Double = 0.0,
    val netRevenueKes: Double = 0.0,
    val outstandingObligationsKes: Double = 0.0
)

class MachinaxViewModel @JvmOverloads constructor(
    application: Application
) : AndroidViewModel(application) {

    private val database = MachinaxDatabase.getInstance(application)
    private val sessionPrefs = SessionPreferences(application)
    private val repository = MachinaxRepository(database, sessionPrefs)

    private val _isReady = MutableStateFlow(false)
    val isReady: StateFlow<Boolean> = _isReady.asStateFlow()

    private val _isBusy = MutableStateFlow(false)
    val isBusy: StateFlow<Boolean> = _isBusy.asStateFlow()

    private val _events = MutableSharedFlow<String>(extraBufferCapacity = 8)
    val events: SharedFlow<String> = _events.asSharedFlow()

    val darajaReadiness: DarajaIntegrationReadiness = MpesaGatewayClient.readiness

    val currentUser: StateFlow<UserEntity?> = repository.currentUserFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val platformConfig: StateFlow<PlatformConfigEntity?> = repository.platformConfigFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val machines: StateFlow<List<MachinePackageEntity>> = repository.allMachinesFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val userMachines: StateFlow<List<UserMachineEntity>> = repository.currentUserMachinesFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val transactions: StateFlow<List<WalletTransactionEntity>> = repository.currentUserTransactionsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val deposits: StateFlow<List<DepositRequestEntity>> = repository.currentUserDepositsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val withdrawals: StateFlow<List<WithdrawalRequestEntity>> = repository.currentUserWithdrawalsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val referrals: StateFlow<List<ReferralRecordEntity>> = repository.currentUserReferralsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val notifications: StateFlow<List<NotificationEntity>> = repository.currentUserNotificationsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val unreadNotificationsCount: StateFlow<Int> = notifications
        .map { list -> list.count { !it.isRead } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val supportTickets: StateFlow<List<SupportTicketEntity>> = repository.currentUserSupportTicketsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val activeAnnouncements: StateFlow<List<AnnouncementEntity>> = repository.activeAnnouncementsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    // Admin State
    val currentAdmin: StateFlow<AdminAccountEntity?> = repository.currentAdminFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val adminCount: StateFlow<Int> = repository.adminCountFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val allUsers: StateFlow<List<UserEntity>> = repository.allUsersFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allUserMachines: StateFlow<List<UserMachineEntity>> = repository.allUserMachinesFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allTransactions: StateFlow<List<WalletTransactionEntity>> = repository.allTransactionsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allDeposits: StateFlow<List<DepositRequestEntity>> = repository.allDepositsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allWithdrawals: StateFlow<List<WithdrawalRequestEntity>> = repository.allWithdrawalsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allSupportTickets: StateFlow<List<SupportTicketEntity>> = repository.allSupportTicketsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allAnnouncements: StateFlow<List<AnnouncementEntity>> = repository.allAnnouncementsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val auditLogs: StateFlow<List<AuditLogEntity>> = repository.auditLogsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val adminMetrics: StateFlow<AdminDashboardMetrics> = combine(
        allUsers,
        allUserMachines,
        allDeposits,
        allWithdrawals,
        platformConfig
    ) { users, contracts, deps, wds, config ->
        val buyers = contracts.map { it.userId }.distinct().size
        val activeContracts = contracts.filter { !it.isCompleted }
        val pendingDeps = deps.filter {
            it.status == DepositStatus.STK_PUSH_SENT.name || it.status == DepositStatus.CALLBACK_RECEIVED.name
        }
        val verifiedDepsSum = deps.filter { it.status == DepositStatus.VERIFIED_CREDITED.name }
            .sumOf { it.amountKes }
        val pendingWds = wds.filter { it.status == WithdrawalStatus.PENDING_APPROVAL.name }
        val approvedWds = wds.filter { it.status == WithdrawalStatus.APPROVED.name }
        val paidWdsSum = wds.filter { it.status == WithdrawalStatus.PAID.name }.sumOf { it.amountKes }
        val rev = config?.verifiedBusinessRevenueKes ?: 0.0
        val exp = config?.operatingExpensesKes ?: 0.0
        val outstandingContracts = activeContracts.sumOf {
            (it.estimatedTotalPayoutKes - it.actualDistributedKes).coerceAtLeast(0.0)
        }
        val walletLiability = users.sumOf { it.availableBalanceKes + it.pendingBalanceKes }

        AdminDashboardMetrics(
            totalRegisteredUsers = users.size,
            verifiedUsers = users.count { it.verificationStatus == AccountVerificationStatus.VERIFIED.name },
            machineBuyers = buyers,
            activeInvestmentsCount = activeContracts.size,
            totalVerifiedInvestmentPaymentsKes = verifiedDepsSum,
            totalMachineSalesCount = contracts.size,
            totalMachineSalesVolumeKes = contracts.sumOf { it.purchasePriceKes },
            pendingDepositsCount = pendingDeps.size,
            pendingDepositsAmountKes = pendingDeps.sumOf { it.amountKes },
            pendingWithdrawalsCount = pendingWds.size,
            approvedWithdrawalsCount = approvedWds.size,
            completedPayoutsKes = paidWdsSum,
            verifiedBusinessRevenueKes = rev,
            operatingExpensesKes = exp,
            netRevenueKes = rev - exp,
            outstandingObligationsKes = outstandingContracts + walletLiability
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), AdminDashboardMetrics())

    init {
        viewModelScope.launch {
            repository.ensureInitialized()
            _isReady.value = true
        }
    }

    fun emitMessage(message: String) {
        _events.tryEmit(message)
    }

    fun loginDemoMember(onSuccess: () -> Unit = {}) = runAction {
        repository.loginDemoMember().fold(
            onSuccess = {
                emitMessage("Signed in as ${it.fullName} (Demo Mode)")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Demo sign-in failed.") }
        )
    }

    fun registerUser(
        fullName: String,
        phone: String,
        email: String,
        password: String,
        referralCode: String?,
        onSuccess: () -> Unit
    ) = runAction {
        repository.registerUser(fullName, phone, email, password, referralCode).fold(
            onSuccess = {
                emitMessage("Welcome ${it.fullName}! Member ID: ${it.memberId}")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Registration failed.") }
        )
    }

    fun loginUser(emailOrPhone: String, password: String, onSuccess: () -> Unit) = runAction {
        repository.loginUser(emailOrPhone, password).fold(
            onSuccess = {
                emitMessage("Welcome back, ${it.fullName}")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Login failed.") }
        )
    }

    fun recoverPassword(email: String, phone: String, newPassword: String, onSuccess: () -> Unit) = runAction {
        repository.recoverPassword(email, phone, newPassword).fold(
            onSuccess = {
                emitMessage("Password updated. You may now sign in.")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Recovery failed.") }
        )
    }

    fun changePassword(currentPassword: String, newPassword: String, onSuccess: () -> Unit) = runAction {
        val uid = currentUser.value?.id ?: return@runAction
        repository.changePassword(uid, currentPassword, newPassword).fold(
            onSuccess = {
                emitMessage("Password updated securely.")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Could not update password.") }
        )
    }

    fun submitVerification(docRef: String, otpVerified: Boolean, onSuccess: () -> Unit) = runAction {
        val uid = currentUser.value?.id ?: return@runAction
        repository.submitVerification(uid, docRef, otpVerified).fold(
            onSuccess = {
                emitMessage("Account verified in Demo Mode.")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Verification failed.") }
        )
    }

    fun updateMpesaNumber(phone: String) = runAction {
        val uid = currentUser.value?.id ?: return@runAction
        repository.updateMpesaNumber(uid, phone).fold(
            onSuccess = { emitMessage("Registered M-Pesa number updated.") },
            onFailure = { emitMessage(it.message ?: "Invalid Kenyan phone number.") }
        )
    }

    fun logoutMember() = viewModelScope.launch {
        repository.logoutMember()
        emitMessage("Signed out of member session.")
    }

    fun purchaseMachine(machineId: String, onSuccess: (UserMachineEntity) -> Unit) = runAction {
        val uid = currentUser.value?.id ?: run {
            emitMessage("Please sign in first.")
            return@runAction
        }
        repository.purchaseMachine(uid, machineId).fold(
            onSuccess = { contract ->
                emitMessage("Contract ${contract.contractReference} activated.")
                onSuccess(contract)
            },
            onFailure = { emitMessage(it.message ?: "Purchase failed.") }
        )
    }

    fun initiateMpesaDeposit(amountKes: Double, phone: String, onSuccess: (DepositRequestEntity) -> Unit = {}) = runAction {
        val uid = currentUser.value?.id ?: return@runAction
        repository.initiateMpesaDeposit(uid, amountKes, phone).fold(
            onSuccess = { dep ->
                emitMessage("Daraja STK Push initiated (${dep.checkoutRequestId}). Awaiting callback.")
                onSuccess(dep)
            },
            onFailure = { emitMessage(it.message ?: "STK Push failed.") }
        )
    }

    fun simulateDarajaCallback(depositId: String) = runAction {
        repository.simulateDarajaCallback(depositId).fold(
            onSuccess = {
                emitMessage("Callback received (${it.mpesaReceiptNumber}). Ready for verification.")
            },
            onFailure = { emitMessage(it.message ?: "Callback simulation failed.") }
        )
    }

    fun verifyDepositServerSide(depositId: String) = runAction {
        val actor = currentAdmin.value?.email ?: "DARAJA_RECONCILER"
        repository.verifyAndCreditDeposit(depositId, actor).fold(
            onSuccess = { emitMessage("Deposit verified & credited to wallet.") },
            onFailure = { emitMessage(it.message ?: "Verification failed.") }
        )
    }

    fun failDeposit(depositId: String, reason: String) = runAction {
        repository.failMpesaDeposit(depositId, reason).fold(
            onSuccess = { emitMessage("Deposit marked failed.") },
            onFailure = { emitMessage(it.message ?: "Action failed.") }
        )
    }

    fun requestWithdrawal(amountKes: Double, phone: String, idempotencyKey: String, onSuccess: () -> Unit) = runAction {
        val uid = currentUser.value?.id ?: return@runAction
        repository.requestWithdrawal(uid, amountKes, phone, idempotencyKey).fold(
            onSuccess = {
                emitMessage("Withdrawal ${it.id} queued for scheduled payout.")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Withdrawal request rejected.") }
        )
    }

    fun markNotificationsRead() = viewModelScope.launch {
        val uid = currentUser.value?.id ?: return@launch
        repository.markAllNotificationsRead(uid)
    }

    fun submitSupportTicket(subject: String, category: String, message: String, onSuccess: () -> Unit) = runAction {
        val uid = currentUser.value?.id ?: return@runAction
        repository.submitSupportTicket(uid, subject, category, message).fold(
            onSuccess = {
                emitMessage("Support ticket submitted.")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Could not submit ticket.") }
        )
    }

    // Admin actions
    fun claimFirstAdmin(fullName: String, email: String, password: String, onSuccess: () -> Unit) = runAction {
        repository.claimFirstAdminAccount(fullName, email, password).fold(
            onSuccess = {
                emitMessage("Super Admin initialized for ${it.email}")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Admin claim failed.") }
        )
    }

    fun loginAdmin(email: String, password: String, onSuccess: () -> Unit) = runAction {
        repository.loginAdmin(email, password).fold(
            onSuccess = {
                emitMessage("Admin session active (${it.role})")
                onSuccess()
            },
            onFailure = { emitMessage(it.message ?: "Admin sign-in failed.") }
        )
    }

    fun createSecondaryAdmin(fullName: String, email: String, role: AdminRole, password: String) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.createSecondaryAdmin(admin, fullName, email, role, password).fold(
            onSuccess = { emitMessage("Provisioned ${role.label}: ${it.email}") },
            onFailure = { emitMessage(it.message ?: "Failed to create admin.") }
        )
    }

    fun logoutAdmin() = viewModelScope.launch {
        repository.logoutAdmin()
        emitMessage("Signed out of Admin Portal.")
    }

    fun approveWithdrawal(withdrawalId: String) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.approveWithdrawal(admin, withdrawalId).fold(
            onSuccess = { emitMessage("Withdrawal approved for B2C queue.") },
            onFailure = { emitMessage(it.message ?: "Approval failed.") }
        )
    }

    fun rejectWithdrawal(withdrawalId: String, reason: String) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.rejectWithdrawal(admin, withdrawalId, reason).fold(
            onSuccess = { emitMessage("Withdrawal rejected and refunded to member.") },
            onFailure = { emitMessage(it.message ?: "Rejection failed.") }
        )
    }

    fun markWithdrawalPaid(withdrawalId: String, b2cReceipt: String) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.markWithdrawalPaid(admin, withdrawalId, b2cReceipt).fold(
            onSuccess = { emitMessage("Marked PAID with M-Pesa receipt $b2cReceipt.") },
            onFailure = { emitMessage(it.message ?: "Payout confirmation failed.") }
        )
    }

    fun runVerifiedDistributionCycle() = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.runVerifiedDistributionCycle(admin).fold(
            onSuccess = { summary -> emitMessage(summary) },
            onFailure = { emitMessage(it.message ?: "Distribution failed.") }
        )
    }

    fun updateMachinePackage(
        machine: MachinePackageEntity,
        priceKes: Double,
        durationDays: Int,
        estimatedPayoutKes: Double,
        availableUnits: Int,
        isActive: Boolean
    ) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.updateMachinePackage(admin, machine, priceKes, durationDays, estimatedPayoutKes, availableUnits, isActive).fold(
            onSuccess = { emitMessage("Updated ${machine.name}.") },
            onFailure = { emitMessage(it.message ?: "Update failed.") }
        )
    }

    fun updatePlatformConfig(updated: PlatformConfigEntity) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.updatePlatformConfig(admin, updated).fold(
            onSuccess = { emitMessage("Platform configuration saved.") },
            onFailure = { emitMessage(it.message ?: "Config update failed.") }
        )
    }

    fun toggleUserSuspension(userId: String, suspend: Boolean, reason: String) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.toggleUserSuspension(admin, userId, suspend, reason).fold(
            onSuccess = { emitMessage(if (suspend) "Account suspended." else "Account reactivated.") },
            onFailure = { emitMessage(it.message ?: "Action failed.") }
        )
    }

    fun adminVerifyUser(userId: String) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.adminVerifyUser(admin, userId).fold(
            onSuccess = { emitMessage("Member KYC marked Verified.") },
            onFailure = { emitMessage(it.message ?: "Verification failed.") }
        )
    }

    fun publishAnnouncement(title: String, body: String, severity: String) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.publishAnnouncement(admin, title, body, severity).fold(
            onSuccess = { emitMessage("Announcement published.") },
            onFailure = { emitMessage(it.message ?: "Publish failed.") }
        )
    }

    fun replySupportTicket(ticket: SupportTicketEntity, reply: String, resolve: Boolean) = runAction {
        val admin = currentAdmin.value ?: return@runAction
        repository.replySupportTicket(admin, ticket, reply, resolve).fold(
            onSuccess = { emitMessage("Ticket updated.") },
            onFailure = { emitMessage(it.message ?: "Reply failed.") }
        )
    }

    private fun runAction(block: suspend () -> Unit) {
        viewModelScope.launch {
            _isBusy.value = true
            try {
                block()
            } finally {
                _isBusy.value = false
            }
        }
    }
}

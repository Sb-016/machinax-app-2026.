package com.example.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class MachineCategory(val label: String) {
    STARTER("Starter"),
    STANDARD("Standard"),
    ADVANCED("Advanced"),
    PREMIUM("Premium"),
    VIP("VIP"),
    ENTERPRISE("Enterprise")
}

enum class MachineVisualType {
    SOLAR_MICRO_CHARGER,
    POS_TELEMETRY_UNIT,
    EDGE_WIFI_POD,
    SMART_WATER_METER,
    AGRI_MILK_CHILLER,
    EV_BATTERY_SWAP,
    GRAIN_MILLING_HUB,
    SOLAR_COLD_STORAGE,
    TELECOM_MICRO_RELAY,
    CNC_FABRICATION_UNIT,
    BIOGAS_MICRO_GRID,
    INDUSTRIAL_DATA_VAULT
}

enum class AccountVerificationStatus(val label: String) {
    UNVERIFIED("Unverified"),
    PENDING_REVIEW("Pending Review"),
    VERIFIED("Verified")
}

enum class TransactionType(val label: String) {
    DEPOSIT("M-Pesa Deposit"),
    MACHINE_PURCHASE("Machine Purchase"),
    REVENUE_DISTRIBUTION("Verified Distribution"),
    WITHDRAWAL_REQUEST("Withdrawal Hold"),
    WITHDRAWAL_PAID("Withdrawal Paid"),
    WITHDRAWAL_REFUND("Withdrawal Refund"),
    REFERRAL_MARKETING_BONUS("Marketing Referral Bonus")
}

enum class TransactionStatus(val label: String) {
    PENDING("Pending"),
    VERIFIED("Verified"),
    COMPLETED("Completed"),
    REJECTED("Rejected")
}

enum class DepositStatus(val label: String) {
    STK_PUSH_SENT("STK Push Sent"),
    CALLBACK_RECEIVED("Callback Received"),
    VERIFIED_CREDITED("Verified & Credited"),
    FAILED("Failed / Cancelled")
}

enum class WithdrawalStatus(val label: String) {
    PENDING_APPROVAL("Pending Approval"),
    APPROVED("Approved (Payout Queue)"),
    PAID("Paid via M-Pesa B2C"),
    REJECTED("Rejected")
}

enum class AdminRole(val label: String, val permissionsSummary: String) {
    SUPER_ADMIN("Super Admin", "Full platform governance, config, finance & user control"),
    FINANCE_ADMIN("Finance Admin", "Deposits, withdrawals, revenue cycles & financial reporting"),
    OPERATIONS_ADMIN("Operations Admin", "Machines, KYC verification, support & announcements")
}

enum class SupportTicketStatus(val label: String) {
    OPEN("Open"),
    IN_REVIEW("In Review"),
    RESOLVED("Resolved")
}

@Entity(tableName = "users")
data class UserEntity(
    @PrimaryKey val id: String,
    val memberId: String,
    val fullName: String,
    val phoneNumber: String,
    val email: String,
    val passwordHash: String,
    val passwordSalt: String,
    val verificationStatus: String = AccountVerificationStatus.UNVERIFIED.name,
    val kycDocumentRef: String = "",
    val mpesaNumber: String,
    val availableBalanceKes: Double = 0.0,
    val pendingBalanceKes: Double = 0.0,
    val verifiedDepositsKes: Double = 0.0,
    val totalDistributionsKes: Double = 0.0,
    val totalWithdrawalsKes: Double = 0.0,
    val totalInvestedKes: Double = 0.0,
    val referralCode: String,
    val referredByCode: String? = null,
    val referralBonusEarnedKes: Double = 0.0,
    val isSuspended: Boolean = false,
    val suspensionReason: String = "",
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "admin_accounts")
data class AdminAccountEntity(
    @PrimaryKey val id: String,
    val email: String,
    val fullName: String,
    val role: String = AdminRole.SUPER_ADMIN.name,
    val passwordHash: String,
    val passwordSalt: String,
    val isActive: Boolean = true,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "machine_packages")
data class MachinePackageEntity(
    @PrimaryKey val id: String,
    val code: String,
    val name: String,
    val category: String,
    val purchasePriceKes: Double,
    val durationDays: Int,
    val estimatedTotalPayoutKes: Double,
    val projectedDailyDistributionKes: Double,
    val description: String,
    val revenueSourceSummary: String,
    val contractTerms: String,
    val availableUnits: Int,
    val totalSoldUnits: Int = 0,
    val visualType: String,
    val tierImageKey: String,
    val isActive: Boolean = true
)

@Entity(tableName = "user_machines")
data class UserMachineEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val machineId: String,
    val machineName: String,
    val category: String,
    val visualType: String,
    val purchasePriceKes: Double,
    val durationDays: Int,
    val estimatedTotalPayoutKes: Double,
    val projectedDailyDistributionKes: Double,
    val actualDistributedKes: Double = 0.0,
    val daysPaid: Int = 0,
    val purchasedAt: Long = System.currentTimeMillis(),
    val completedAt: Long? = null,
    val isCompleted: Boolean = false,
    val contractReference: String
) {
    val remainingDays: Int
        get() = (durationDays - daysPaid).coerceAtLeast(0)

    val progressFraction: Float
        get() = if (durationDays <= 0) 0f else (daysPaid.toFloat() / durationDays.toFloat()).coerceIn(0f, 1f)
}

@Entity(tableName = "wallet_transactions")
data class WalletTransactionEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val type: String,
    val amountKes: Double,
    val balanceAfterKes: Double,
    val status: String,
    val referenceCode: String,
    val description: String,
    val isSimulated: Boolean = true,
    val immutableHash: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "deposit_requests")
data class DepositRequestEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val userName: String,
    val mpesaPhone: String,
    val amountKes: Double,
    val checkoutRequestId: String,
    val merchantRequestId: String,
    val mpesaReceiptNumber: String = "",
    val status: String = DepositStatus.STK_PUSH_SENT.name,
    val callbackPayloadJson: String = "",
    val failureReason: String = "",
    val isSimulated: Boolean = true,
    val createdAt: Long = System.currentTimeMillis(),
    val verifiedAt: Long? = null,
    val verifiedByAdmin: String? = null
)

@Entity(tableName = "withdrawal_requests")
data class WithdrawalRequestEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val userName: String,
    val mpesaPhone: String,
    val amountKes: Double,
    val status: String = WithdrawalStatus.PENDING_APPROVAL.name,
    val idempotencyKey: String,
    val scheduledWindow: String,
    val adminNote: String = "",
    val rejectionReason: String = "",
    val mpesaB2cReceipt: String = "",
    val isSimulated: Boolean = true,
    val requestedAt: Long = System.currentTimeMillis(),
    val processedAt: Long? = null,
    val processedByAdmin: String? = null
)

@Entity(tableName = "referral_records")
data class ReferralRecordEntity(
    @PrimaryKey val id: String,
    val referrerUserId: String,
    val referredUserId: String,
    val referredMemberName: String,
    val referredMemberId: String,
    val referralCode: String,
    val bonusAmountKes: Double,
    val budgetSource: String = "Approved Marketing Budget",
    val status: String = "CREDITED",
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "notifications")
data class NotificationEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val title: String,
    val message: String,
    val category: String,
    val isRead: Boolean = false,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "support_tickets")
data class SupportTicketEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val userName: String,
    val subject: String,
    val category: String,
    val message: String,
    val status: String = SupportTicketStatus.OPEN.name,
    val adminReply: String = "",
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "announcements")
data class AnnouncementEntity(
    @PrimaryKey val id: String,
    val title: String,
    val body: String,
    val severity: String = "INFO",
    val isActive: Boolean = true,
    val createdByAdmin: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "audit_logs")
data class AuditLogEntity(
    @PrimaryKey val id: String,
    val actorId: String,
    val actorRole: String,
    val action: String,
    val targetEntity: String,
    val details: String,
    val checksum: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "platform_config")
data class PlatformConfigEntity(
    @PrimaryKey val id: Int = 1,
    val isDemoMode: Boolean = true,
    val minWithdrawalKes: Double = 250.0,
    val maxPlatformDailyWithdrawalKes: Double = 350_000.0,
    val withdrawalDayOne: String = "Tuesday",
    val withdrawalDayTwo: String = "Friday",
    val marketingBudgetKes: Double = 500_000.0,
    val marketingBudgetSpentKes: Double = 1_500.0,
    val referralBonusKes: Double = 150.0,
    val verifiedBusinessRevenueKes: Double = 1_250_000.0,
    val operatingExpensesKes: Double = 410_000.0
)

data class EarningsBreakdown(
    val capitalKes: Double,
    val projectedSurplusKes: Double,
    val estimatedTotalPayoutKes: Double,
    val earningDays: Int,
    val illustrativeDailyDistributionKes: Double,
    val capitalPortionRatio: Float
) {
    companion object {
        fun calculate(purchasePriceKes: Double, estimatedTotalPayoutKes: Double, earningDays: Int): EarningsBreakdown {
            val safeDays = earningDays.coerceAtLeast(1)
            val safePrice = purchasePriceKes.coerceAtLeast(0.0)
            val safeTotal = estimatedTotalPayoutKes.coerceAtLeast(0.0)
            val surplus = (safeTotal - safePrice).coerceAtLeast(0.0)
            val daily = safeTotal / safeDays.toDouble()
            val ratio = if (safeTotal > 0.0) (safePrice / safeTotal).toFloat().coerceIn(0f, 1f) else 1f
            return EarningsBreakdown(
                capitalKes = safePrice,
                projectedSurplusKes = surplus,
                estimatedTotalPayoutKes = safeTotal,
                earningDays = safeDays,
                illustrativeDailyDistributionKes = daily,
                capitalPortionRatio = ratio
            )
        }
    }
}

package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.example.data.model.AdminAccountEntity
import com.example.data.model.AnnouncementEntity
import com.example.data.model.AuditLogEntity
import com.example.data.model.DepositRequestEntity
import com.example.data.model.MachinePackageEntity
import com.example.data.model.NotificationEntity
import com.example.data.model.PlatformConfigEntity
import com.example.data.model.ReferralRecordEntity
import com.example.data.model.SupportTicketEntity
import com.example.data.model.UserEntity
import com.example.data.model.UserMachineEntity
import com.example.data.model.WalletTransactionEntity
import com.example.data.model.WithdrawalRequestEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface MachinaxDao {
    // Users
    @Query("SELECT * FROM users WHERE id = :userId LIMIT 1")
    fun observeUser(userId: String): Flow<UserEntity?>

    @Query("SELECT * FROM users WHERE id = :userId LIMIT 1")
    suspend fun getUserById(userId: String): UserEntity?

    @Query("SELECT * FROM users WHERE LOWER(email) = LOWER(:email) LIMIT 1")
    suspend fun getUserByEmail(email: String): UserEntity?

    @Query("SELECT * FROM users WHERE phoneNumber = :phone LIMIT 1")
    suspend fun getUserByPhone(phone: String): UserEntity?

    @Query("SELECT * FROM users WHERE UPPER(referralCode) = UPPER(:code) LIMIT 1")
    suspend fun getUserByReferralCode(code: String): UserEntity?

    @Query("SELECT * FROM users ORDER BY createdAt DESC")
    fun observeAllUsers(): Flow<List<UserEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertUser(user: UserEntity)

    // Admins
    @Query("SELECT * FROM admin_accounts ORDER BY createdAt ASC")
    fun observeAdmins(): Flow<List<AdminAccountEntity>>

    @Query("SELECT COUNT(*) FROM admin_accounts")
    fun observeAdminCount(): Flow<Int>

    @Query("SELECT COUNT(*) FROM admin_accounts")
    suspend fun getAdminCount(): Int

    @Query("SELECT * FROM admin_accounts WHERE LOWER(email) = LOWER(:email) LIMIT 1")
    suspend fun getAdminByEmail(email: String): AdminAccountEntity?

    @Query("SELECT * FROM admin_accounts WHERE id = :id LIMIT 1")
    suspend fun getAdminById(id: String): AdminAccountEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAdmin(admin: AdminAccountEntity)

    // Machines
    @Query("SELECT * FROM machine_packages ORDER BY purchasePriceKes ASC")
    fun observeAllMachines(): Flow<List<MachinePackageEntity>>

    @Query("SELECT * FROM machine_packages WHERE id = :machineId LIMIT 1")
    fun observeMachine(machineId: String): Flow<MachinePackageEntity?>

    @Query("SELECT * FROM machine_packages WHERE id = :machineId LIMIT 1")
    suspend fun getMachineById(machineId: String): MachinePackageEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMachines(machines: List<MachinePackageEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMachine(machine: MachinePackageEntity)

    // User Machines (Investments)
    @Query("SELECT * FROM user_machines WHERE userId = :userId ORDER BY purchasedAt DESC")
    fun observeUserMachines(userId: String): Flow<List<UserMachineEntity>>

    @Query("SELECT * FROM user_machines ORDER BY purchasedAt DESC")
    fun observeAllUserMachines(): Flow<List<UserMachineEntity>>

    @Query("SELECT * FROM user_machines WHERE isCompleted = 0")
    suspend fun getActiveUserMachines(): List<UserMachineEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertUserMachine(userMachine: UserMachineEntity)

    @Update
    suspend fun updateUserMachine(userMachine: UserMachineEntity)

    // Wallet Transactions (Immutable Ledger)
    @Query("SELECT * FROM wallet_transactions WHERE userId = :userId ORDER BY createdAt DESC")
    fun observeUserTransactions(userId: String): Flow<List<WalletTransactionEntity>>

    @Query("SELECT * FROM wallet_transactions ORDER BY createdAt DESC")
    fun observeAllTransactions(): Flow<List<WalletTransactionEntity>>

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insertTransaction(tx: WalletTransactionEntity)

    // Deposits
    @Query("SELECT * FROM deposit_requests WHERE userId = :userId ORDER BY createdAt DESC")
    fun observeUserDeposits(userId: String): Flow<List<DepositRequestEntity>>

    @Query("SELECT * FROM deposit_requests ORDER BY createdAt DESC")
    fun observeAllDeposits(): Flow<List<DepositRequestEntity>>

    @Query("SELECT * FROM deposit_requests WHERE id = :depositId LIMIT 1")
    suspend fun getDepositById(depositId: String): DepositRequestEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDeposit(deposit: DepositRequestEntity)

    // Withdrawals
    @Query("SELECT * FROM withdrawal_requests WHERE userId = :userId ORDER BY requestedAt DESC")
    fun observeUserWithdrawals(userId: String): Flow<List<WithdrawalRequestEntity>>

    @Query("SELECT * FROM withdrawal_requests ORDER BY requestedAt DESC")
    fun observeAllWithdrawals(): Flow<List<WithdrawalRequestEntity>>

    @Query("SELECT * FROM withdrawal_requests WHERE id = :withdrawalId LIMIT 1")
    suspend fun getWithdrawalById(withdrawalId: String): WithdrawalRequestEntity?

    @Query("SELECT COUNT(*) FROM withdrawal_requests WHERE userId = :userId AND status IN ('PENDING_APPROVAL', 'APPROVED')")
    suspend fun countActiveWithdrawalsForUser(userId: String): Int

    @Query("SELECT COUNT(*) FROM withdrawal_requests WHERE idempotencyKey = :key")
    suspend fun countWithdrawalsByIdempotencyKey(key: String): Int

    @Query("SELECT COALESCE(SUM(amountKes), 0.0) FROM withdrawal_requests WHERE requestedAt >= :dayStartMillis AND status != 'REJECTED'")
    suspend fun sumPlatformWithdrawalsSince(dayStartMillis: Long): Double

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWithdrawal(withdrawal: WithdrawalRequestEntity)

    // Referrals
    @Query("SELECT * FROM referral_records WHERE referrerUserId = :userId ORDER BY createdAt DESC")
    fun observeUserReferrals(userId: String): Flow<List<ReferralRecordEntity>>

    @Query("SELECT * FROM referral_records ORDER BY createdAt DESC")
    fun observeAllReferrals(): Flow<List<ReferralRecordEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertReferral(referral: ReferralRecordEntity)

    // Notifications
    @Query("SELECT * FROM notifications WHERE userId = :userId ORDER BY createdAt DESC")
    fun observeUserNotifications(userId: String): Flow<List<NotificationEntity>>

    @Query("UPDATE notifications SET isRead = 1 WHERE userId = :userId")
    suspend fun markAllNotificationsRead(userId: String)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertNotification(notification: NotificationEntity)

    // Support Tickets
    @Query("SELECT * FROM support_tickets WHERE userId = :userId ORDER BY updatedAt DESC")
    fun observeUserSupportTickets(userId: String): Flow<List<SupportTicketEntity>>

    @Query("SELECT * FROM support_tickets ORDER BY updatedAt DESC")
    fun observeAllSupportTickets(): Flow<List<SupportTicketEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSupportTicket(ticket: SupportTicketEntity)

    // Announcements
    @Query("SELECT * FROM announcements WHERE isActive = 1 ORDER BY createdAt DESC")
    fun observeActiveAnnouncements(): Flow<List<AnnouncementEntity>>

    @Query("SELECT * FROM announcements ORDER BY createdAt DESC")
    fun observeAllAnnouncements(): Flow<List<AnnouncementEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAnnouncement(announcement: AnnouncementEntity)

    // Audit Logs
    @Query("SELECT * FROM audit_logs ORDER BY createdAt DESC LIMIT 200")
    fun observeAuditLogs(): Flow<List<AuditLogEntity>>

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insertAuditLog(log: AuditLogEntity)

    // Platform Config
    @Query("SELECT * FROM platform_config WHERE id = 1 LIMIT 1")
    fun observePlatformConfig(): Flow<PlatformConfigEntity?>

    @Query("SELECT * FROM platform_config WHERE id = 1 LIMIT 1")
    suspend fun getPlatformConfig(): PlatformConfigEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertPlatformConfig(config: PlatformConfigEntity)
}

package com.example.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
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
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

@Database(
    entities = [
        UserEntity::class,
        AdminAccountEntity::class,
        MachinePackageEntity::class,
        UserMachineEntity::class,
        WalletTransactionEntity::class,
        DepositRequestEntity::class,
        WithdrawalRequestEntity::class,
        ReferralRecordEntity::class,
        NotificationEntity::class,
        SupportTicketEntity::class,
        AnnouncementEntity::class,
        AuditLogEntity::class,
        PlatformConfigEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class MachinaxDatabase : RoomDatabase() {
    abstract fun machinaxDao(): MachinaxDao

    suspend fun ensureSeeded() {
        val dao = machinaxDao()
        if (dao.getPlatformConfig() == null) {
            dao.upsertPlatformConfig(SeedData.initialPlatformConfig())
            dao.upsertMachines(SeedData.initialMachines())
            SeedData.initialUsers().forEach { dao.upsertUser(it) }
            SeedData.initialUserMachines().forEach { dao.upsertUserMachine(it) }
            SeedData.initialTransactions().forEach { dao.insertTransaction(it) }
            SeedData.initialDeposits().forEach { dao.upsertDeposit(it) }
            SeedData.initialWithdrawals().forEach { dao.upsertWithdrawal(it) }
            SeedData.initialReferrals().forEach { dao.insertReferral(it) }
            SeedData.initialNotifications().forEach { dao.insertNotification(it) }
            SeedData.initialSupportTickets().forEach { dao.upsertSupportTicket(it) }
            SeedData.initialAnnouncements().forEach { dao.upsertAnnouncement(it) }
            SeedData.initialAuditLogs().forEach { dao.insertAuditLog(it) }
        }
    }

    companion object {
        @Volatile
        private var INSTANCE: MachinaxDatabase? = null

        fun getInstance(context: Context): MachinaxDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    MachinaxDatabase::class.java,
                    "machinax_ledger.db"
                ).build().also { db ->
                    INSTANCE = db
                    CoroutineScope(Dispatchers.IO).launch {
                        db.ensureSeeded()
                    }
                }
            }
        }
    }
}

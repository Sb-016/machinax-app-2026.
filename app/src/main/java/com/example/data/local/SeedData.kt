package com.example.data.local

import com.example.data.model.AccountVerificationStatus
import com.example.data.model.AnnouncementEntity
import com.example.data.model.AuditLogEntity
import com.example.data.model.DepositRequestEntity
import com.example.data.model.DepositStatus
import com.example.data.model.MachineCategory
import com.example.data.model.MachinePackageEntity
import com.example.data.model.MachineVisualType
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

object SeedData {
    const val DEMO_USER_ID = "USR_DEMO_WANJIKU"

    fun initialPlatformConfig(): PlatformConfigEntity = PlatformConfigEntity(
        id = 1,
        isDemoMode = true,
        minWithdrawalKes = 250.0,
        maxPlatformDailyWithdrawalKes = 350_000.0,
        withdrawalDayOne = "Tuesday",
        withdrawalDayTwo = "Friday",
        marketingBudgetKes = 500_000.0,
        marketingBudgetSpentKes = 1_500.0,
        referralBonusKes = 150.0,
        verifiedBusinessRevenueKes = 1_480_000.0,
        operatingExpensesKes = 435_000.0
    )

    fun initialMachines(): List<MachinePackageEntity> = listOf(
        MachinePackageEntity(
            id = "MCH_01",
            code = "MX-ST-200",
            name = "Solar Micro-Charger Node",
            category = MachineCategory.STARTER.name,
            purchasePriceKes = 200.0,
            durationDays = 12,
            estimatedTotalPayoutKes = 300.0,
            projectedDailyDistributionKes = 25.0,
            description = "Compact 40W solar phone & lantern charging telemetry node deployed at peri-urban Kenyan boda-boda stages.",
            revenueSourceSummary = "Pay-per-charge kiosk micro-fees collected via till & telemetry logs.",
            contractTerms = "12-day revenue-sharing agreement. Illustrative payout includes KSh 200 capital allocation plus KSh 100 projected surplus subject to verified stage revenue.",
            availableUnits = 120,
            totalSoldUnits = 42,
            visualType = MachineVisualType.SOLAR_MICRO_CHARGER.name,
            tierImageKey = "starter"
        ),
        MachinePackageEntity(
            id = "MCH_02",
            code = "MX-ST-500",
            name = "Kiosk POS Telemetry Unit",
            category = MachineCategory.STARTER.name,
            purchasePriceKes = 500.0,
            durationDays = 12,
            estimatedTotalPayoutKes = 720.0,
            projectedDailyDistributionKes = 60.0,
            description = "Smart merchant inventory and M-Pesa receipt terminal leased to neighborhood dukas in Nairobi and Kisumu.",
            revenueSourceSummary = "Daily merchant SaaS & transaction telemetry service fees.",
            contractTerms = "12-day cycle. Capital KSh 500 + illustrative surplus KSh 220 contingent on verified merchant SaaS collections.",
            availableUnits = 85,
            totalSoldUnits = 31,
            visualType = MachineVisualType.POS_TELEMETRY_UNIT.name,
            tierImageKey = "starter"
        ),
        MachinePackageEntity(
            id = "MCH_03",
            code = "MX-SD-1500",
            name = "Edge Wi-Fi Hotspot Pod",
            category = MachineCategory.STANDARD.name,
            purchasePriceKes = 1_500.0,
            durationDays = 14,
            estimatedTotalPayoutKes = 2_100.0,
            projectedDailyDistributionKes = 150.0,
            description = "High-efficiency fiber-backed community Wi-Fi router delivering affordable KSh 10 daily bundles across estates.",
            revenueSourceSummary = "Prepaid hotspot voucher sales settled daily into operations treasury.",
            contractTerms = "14-day revenue-share term. Illustrative KSh 1,500 capital + KSh 600 projected surplus backed by voucher revenue.",
            availableUnits = 60,
            totalSoldUnits = 24,
            visualType = MachineVisualType.EDGE_WIFI_POD.name,
            tierImageKey = "starter"
        ),
        MachinePackageEntity(
            id = "MCH_04",
            code = "MX-SD-3500",
            name = "Smart Water Dispensing Meter",
            category = MachineCategory.STANDARD.name,
            purchasePriceKes = 3_500.0,
            durationDays = 16,
            estimatedTotalPayoutKes = 4_960.0,
            projectedDailyDistributionKes = 310.0,
            description = "Automated UV-purified water ATM meter providing M-Pesa pay-as-you-fetch clean water in high-density wards.",
            revenueSourceSummary = "Per-liter clean water dispensing revenue verified via flow sensors.",
            contractTerms = "16-day operational share. KSh 3,500 capital + KSh 1,460 illustrative surplus based on metered water sales.",
            availableUnits = 42,
            totalSoldUnits = 19,
            visualType = MachineVisualType.SMART_WATER_METER.name,
            tierImageKey = "starter"
        ),
        MachinePackageEntity(
            id = "MCH_05",
            code = "MX-AD-7500",
            name = "Agri-Cold Milk Chiller Node",
            category = MachineCategory.ADVANCED.name,
            purchasePriceKes = 7_500.0,
            durationDays = 18,
            estimatedTotalPayoutKes = 10_800.0,
            projectedDailyDistributionKes = 600.0,
            description = "Solar-assisted dairy cooling unit preserving morning milk harvests for cooperative farmers in Kiambu and Eldoret.",
            revenueSourceSummary = "Per-liter cooperative chilling service fee & spoilage reduction contract.",
            contractTerms = "18-day revenue-share schedule. KSh 7,500 capital + KSh 3,300 illustrative surplus tied to dairy throughput.",
            availableUnits = 28,
            totalSoldUnits = 14,
            visualType = MachineVisualType.AGRI_MILK_CHILLER.name,
            tierImageKey = "industrial"
        ),
        MachinePackageEntity(
            id = "MCH_06",
            code = "MX-AD-15000",
            name = "Boda EV Battery Swap Bay",
            category = MachineCategory.ADVANCED.name,
            purchasePriceKes = 15_000.0,
            durationDays = 20,
            estimatedTotalPayoutKes = 22_000.0,
            projectedDailyDistributionKes = 1_100.0,
            description = "Dual-slot lithium battery fast-swap cabinet serving electric boda-boda riders on high-traffic Nairobi corridors.",
            revenueSourceSummary = "Rider battery swap fees reconciled against grid & solar energy costs.",
            contractTerms = "20-day contract. KSh 15,000 capital + KSh 7,000 illustrative surplus dependent on verified daily swaps.",
            availableUnits = 18,
            totalSoldUnits = 11,
            visualType = MachineVisualType.EV_BATTERY_SWAP.name,
            tierImageKey = "industrial"
        ),
        MachinePackageEntity(
            id = "MCH_07",
            code = "MX-PR-25000",
            name = "Automated Grain Milling Hub",
            category = MachineCategory.PREMIUM.name,
            purchasePriceKes = 25_000.0,
            durationDays = 22,
            estimatedTotalPayoutKes = 36_300.0,
            projectedDailyDistributionKes = 1_650.0,
            description = "IoT-monitored commercial posho & flour milling assembly serving regional agro-processors in Nakuru.",
            revenueSourceSummary = "Kilogram milling toll fees audited by IoT load-cell counters.",
            contractTerms = "22-day cycle. KSh 25,000 capital + KSh 11,300 illustrative surplus subject to mill throughput.",
            availableUnits = 14,
            totalSoldUnits = 7,
            visualType = MachineVisualType.GRAIN_MILLING_HUB.name,
            tierImageKey = "industrial"
        ),
        MachinePackageEntity(
            id = "MCH_08",
            code = "MX-PR-40000",
            name = "Solar Cold-Chain Storage Pod",
            category = MachineCategory.PREMIUM.name,
            purchasePriceKes = 40_000.0,
            durationDays = 24,
            estimatedTotalPayoutKes = 58_800.0,
            projectedDailyDistributionKes = 2_450.0,
            description = "Off-grid walk-in produce refrigeration unit serving horticultural exporters in Naivasha and Meru.",
            revenueSourceSummary = "Crate storage lease revenue from verified agribusiness off-takers.",
            contractTerms = "24-day contract. KSh 40,000 capital + KSh 18,800 illustrative surplus backed by cold-room leases.",
            availableUnits = 10,
            totalSoldUnits = 5,
            visualType = MachineVisualType.SOLAR_COLD_STORAGE.name,
            tierImageKey = "industrial"
        ),
        MachinePackageEntity(
            id = "MCH_09",
            code = "MX-VP-60000",
            name = "5G Micro-Relay Telecom Rack",
            category = MachineCategory.VIP.name,
            purchasePriceKes = 60_000.0,
            durationDays = 26,
            estimatedTotalPayoutKes = 88_400.0,
            projectedDailyDistributionKes = 3_400.0,
            description = "Rooftop carrier-neutral micro-cell backhaul node leasing bandwidth capacity in dense commercial districts.",
            revenueSourceSummary = "Monthly & daily wholesale carrier backhaul SLA payments.",
            contractTerms = "26-day VIP share. KSh 60,000 capital + KSh 28,400 illustrative surplus tied to uptime SLAs.",
            availableUnits = 6,
            totalSoldUnits = 4,
            visualType = MachineVisualType.TELECOM_MICRO_RELAY.name,
            tierImageKey = "enterprise"
        ),
        MachinePackageEntity(
            id = "MCH_10",
            code = "MX-VP-75000",
            name = "Commercial CNC Fabrication Unit",
            category = MachineCategory.VIP.name,
            purchasePriceKes = 75_000.0,
            durationDays = 28,
            estimatedTotalPayoutKes = 112_000.0,
            projectedDailyDistributionKes = 4_000.0,
            description = "Precision multi-axis industrial router producing furniture & metal components for Nairobi Industrial Area SMEs.",
            revenueSourceSummary = "B2B fabrication job-hour billing & enterprise production contracts.",
            contractTerms = "28-day agreement. KSh 75,000 capital + KSh 37,000 illustrative surplus contingent on job utilization.",
            availableUnits = 5,
            totalSoldUnits = 3,
            visualType = MachineVisualType.CNC_FABRICATION_UNIT.name,
            tierImageKey = "enterprise"
        ),
        MachinePackageEntity(
            id = "MCH_11",
            code = "MX-EN-90000",
            name = "Bio-Gas Micro-Grid Plant",
            category = MachineCategory.ENTERPRISE.name,
            purchasePriceKes = 90_000.0,
            durationDays = 30,
            estimatedTotalPayoutKes = 135_000.0,
            projectedDailyDistributionKes = 4_500.0,
            description = "Clean anaerobic agricultural waste-to-power generator supplying captive electricity to rural tea & flower farms.",
            revenueSourceSummary = "Power Purchase Agreement (PPA) kWh billing & bio-fertilizer sales.",
            contractTerms = "30-day enterprise cycle. KSh 90,000 capital + KSh 45,000 illustrative surplus backed by farm PPAs.",
            availableUnits = 3,
            totalSoldUnits = 2,
            visualType = MachineVisualType.BIOGAS_MICRO_GRID.name,
            tierImageKey = "enterprise"
        ),
        MachinePackageEntity(
            id = "MCH_12",
            code = "MX-EN-100000",
            name = "Industrial Edge Data Vault",
            category = MachineCategory.ENTERPRISE.name,
            purchasePriceKes = 100_000.0,
            durationDays = 30,
            estimatedTotalPayoutKes = 150_000.0,
            projectedDailyDistributionKes = 5_000.0,
            description = "Liquid-cooled modular compute & encrypted backup cluster hosted in Tier-III Kenyan data center racks.",
            revenueSourceSummary = "Enterprise colocation, GPU inference & sovereign backup contracts.",
            contractTerms = "30-day flagship share. KSh 100,000 capital + KSh 50,000 illustrative surplus subject to verified rack revenue.",
            availableUnits = 2,
            totalSoldUnits = 1,
            visualType = MachineVisualType.INDUSTRIAL_DATA_VAULT.name,
            tierImageKey = "enterprise"
        )
    )

    fun initialUsers(): List<UserEntity> {
        val now = System.currentTimeMillis()
        val demoSalt = SecurityUtils.generateSaltBase64()
        val demoHash = SecurityUtils.hashPassword("MachinaxDemo#2026", demoSalt)
        val secondSalt = SecurityUtils.generateSaltBase64()
        val secondHash = SecurityUtils.hashPassword("MachinaxMember#2026", secondSalt)

        return listOf(
            UserEntity(
                id = DEMO_USER_ID,
                memberId = "MX-KE-26-4819",
                fullName = "Wanjiku Kamau",
                phoneNumber = "+254712345678",
                email = "wanjiku@machinax.co.ke",
                passwordHash = demoHash,
                passwordSalt = demoSalt,
                verificationStatus = AccountVerificationStatus.VERIFIED.name,
                kycDocumentRef = "KE-ID-2948****",
                mpesaNumber = "+254712345678",
                availableBalanceKes = 6_450.0,
                pendingBalanceKes = 500.0,
                verifiedDepositsKes = 12_000.0,
                totalDistributionsKes = 4_925.0,
                totalWithdrawalsKes = 1_500.0,
                totalInvestedKes = 9_200.0,
                referralCode = "MX-WANJ882",
                referredByCode = null,
                referralBonusEarnedKes = 300.0,
                isSuspended = false,
                createdAt = now - 14L * 86_400_000L
            ),
            UserEntity(
                id = "USR_DEMO_OMONDI",
                memberId = "MX-KE-26-5104",
                fullName = "Brian Omondi",
                phoneNumber = "+254722987654",
                email = "brian.omondi@machinax.co.ke",
                passwordHash = secondHash,
                passwordSalt = secondSalt,
                verificationStatus = AccountVerificationStatus.VERIFIED.name,
                kycDocumentRef = "KE-ID-3182****",
                mpesaNumber = "+254722987654",
                availableBalanceKes = 4_200.0,
                pendingBalanceKes = 0.0,
                verifiedDepositsKes = 20_000.0,
                totalDistributionsKes = 6_600.0,
                totalWithdrawalsKes = 4_000.0,
                totalInvestedKes = 15_000.0,
                referralCode = "MX-BRIA304",
                referredByCode = "MX-WANJ882",
                referralBonusEarnedKes = 0.0,
                isSuspended = false,
                createdAt = now - 10L * 86_400_000L
            )
        )
    }

    fun initialUserMachines(): List<UserMachineEntity> {
        val now = System.currentTimeMillis()
        val dayMs = 86_400_000L
        return listOf(
            UserMachineEntity(
                id = "UM_001",
                userId = DEMO_USER_ID,
                machineId = "MCH_05",
                machineName = "Agri-Cold Milk Chiller Node",
                category = MachineCategory.ADVANCED.name,
                visualType = MachineVisualType.AGRI_MILK_CHILLER.name,
                purchasePriceKes = 7_500.0,
                durationDays = 18,
                estimatedTotalPayoutKes = 10_800.0,
                projectedDailyDistributionKes = 600.0,
                actualDistributedKes = 3_600.0,
                daysPaid = 6,
                purchasedAt = now - 6L * dayMs,
                isCompleted = false,
                contractReference = "CNT-MX-2026-0194"
            ),
            UserMachineEntity(
                id = "UM_002",
                userId = DEMO_USER_ID,
                machineId = "MCH_03",
                machineName = "Edge Wi-Fi Hotspot Pod",
                category = MachineCategory.STANDARD.name,
                visualType = MachineVisualType.EDGE_WIFI_POD.name,
                purchasePriceKes = 1_500.0,
                durationDays = 14,
                estimatedTotalPayoutKes = 2_100.0,
                projectedDailyDistributionKes = 150.0,
                actualDistributedKes = 1_050.0,
                daysPaid = 7,
                purchasedAt = now - 7L * dayMs,
                isCompleted = false,
                contractReference = "CNT-MX-2026-0171"
            ),
            UserMachineEntity(
                id = "UM_003",
                userId = DEMO_USER_ID,
                machineId = "MCH_01",
                machineName = "Solar Micro-Charger Node",
                category = MachineCategory.STARTER.name,
                visualType = MachineVisualType.SOLAR_MICRO_CHARGER.name,
                purchasePriceKes = 200.0,
                durationDays = 12,
                estimatedTotalPayoutKes = 300.0,
                projectedDailyDistributionKes = 25.0,
                actualDistributedKes = 275.0,
                daysPaid = 12,
                purchasedAt = now - 13L * dayMs,
                completedAt = now - 1L * dayMs,
                isCompleted = true,
                contractReference = "CNT-MX-2026-0098"
            ),
            UserMachineEntity(
                id = "UM_004",
                userId = "USR_DEMO_OMONDI",
                machineId = "MCH_06",
                machineName = "Boda EV Battery Swap Bay",
                category = MachineCategory.ADVANCED.name,
                visualType = MachineVisualType.EV_BATTERY_SWAP.name,
                purchasePriceKes = 15_000.0,
                durationDays = 20,
                estimatedTotalPayoutKes = 22_000.0,
                projectedDailyDistributionKes = 1_100.0,
                actualDistributedKes = 6_600.0,
                daysPaid = 6,
                purchasedAt = now - 6L * dayMs,
                isCompleted = false,
                contractReference = "CNT-MX-2026-0205"
            )
        )
    }

    fun initialTransactions(): List<WalletTransactionEntity> {
        val now = System.currentTimeMillis()
        val hourMs = 3_600_000L
        return listOf(
            WalletTransactionEntity(
                id = "TX_001",
                userId = DEMO_USER_ID,
                type = TransactionType.REVENUE_DISTRIBUTION.name,
                amountKes = 750.0,
                balanceAfterKes = 6_450.0,
                status = TransactionStatus.VERIFIED.name,
                referenceCode = "DIST-2026-8841",
                description = "Daily verified distribution (Agri-Cold Chiller + Edge Wi-Fi)",
                isSimulated = true,
                immutableHash = SecurityUtils.sha256("TX_001|750.0|DIST-2026-8841"),
                createdAt = now - 3L * hourMs
            ),
            WalletTransactionEntity(
                id = "TX_002",
                userId = DEMO_USER_ID,
                type = TransactionType.WITHDRAWAL_REQUEST.name,
                amountKes = 500.0,
                balanceAfterKes = 5_700.0,
                status = TransactionStatus.PENDING.name,
                referenceCode = "WD-REQ-7712",
                description = "Pending M-Pesa withdrawal (Tuesday/Friday payout window)",
                isSimulated = true,
                immutableHash = SecurityUtils.sha256("TX_002|500.0|WD-REQ-7712"),
                createdAt = now - 18L * hourMs
            ),
            WalletTransactionEntity(
                id = "TX_003",
                userId = DEMO_USER_ID,
                type = TransactionType.REFERRAL_MARKETING_BONUS.name,
                amountKes = 150.0,
                balanceAfterKes = 6_200.0,
                status = TransactionStatus.VERIFIED.name,
                referenceCode = "MKT-REF-3304",
                description = "Approved Marketing Budget bonus for referring Brian Omondi",
                isSimulated = true,
                immutableHash = SecurityUtils.sha256("TX_003|150.0|MKT-REF-3304"),
                createdAt = now - 48L * hourMs
            ),
            WalletTransactionEntity(
                id = "TX_004",
                userId = DEMO_USER_ID,
                type = TransactionType.MACHINE_PURCHASE.name,
                amountKes = 7_500.0,
                balanceAfterKes = 6_050.0,
                status = TransactionStatus.COMPLETED.name,
                referenceCode = "CNT-MX-2026-0194",
                description = "Purchased Agri-Cold Milk Chiller Node (18-day contract)",
                isSimulated = true,
                immutableHash = SecurityUtils.sha256("TX_004|7500.0|CNT-MX-2026-0194"),
                createdAt = now - 144L * hourMs
            ),
            WalletTransactionEntity(
                id = "TX_005",
                userId = DEMO_USER_ID,
                type = TransactionType.DEPOSIT.name,
                amountKes = 12_000.0,
                balanceAfterKes = 13_550.0,
                status = TransactionStatus.VERIFIED.name,
                referenceCode = "SIM-DAR-8920KL",
                description = "Verified Demo M-Pesa Daraja STK deposit",
                isSimulated = true,
                immutableHash = SecurityUtils.sha256("TX_005|12000.0|SIM-DAR-8920KL"),
                createdAt = now - 160L * hourMs
            )
        )
    }

    fun initialDeposits(): List<DepositRequestEntity> {
        val now = System.currentTimeMillis()
        return listOf(
            DepositRequestEntity(
                id = "DEP_001",
                userId = DEMO_USER_ID,
                userName = "Wanjiku Kamau",
                mpesaPhone = "+254712345678",
                amountKes = 12_000.0,
                checkoutRequestId = "ws_CO_DEMO_01192837",
                merchantRequestId = "29115-34620561-1",
                mpesaReceiptNumber = "SIM-DAR-8920KL",
                status = DepositStatus.VERIFIED_CREDITED.name,
                callbackPayloadJson = "{\"ResultCode\":0,\"ResultDesc\":\"Demo callback verified\"}",
                isSimulated = true,
                createdAt = now - 160L * 3_600_000L,
                verifiedAt = now - 159L * 3_600_000L,
                verifiedByAdmin = "SYSTEM_RECONCILER"
            ),
            DepositRequestEntity(
                id = "DEP_002",
                userId = "USR_DEMO_OMONDI",
                userName = "Brian Omondi",
                mpesaPhone = "+254722987654",
                amountKes = 2_500.0,
                checkoutRequestId = "ws_CO_DEMO_88412093",
                merchantRequestId = "29115-99412041-2",
                mpesaReceiptNumber = "SIM-DAR-9914MP",
                status = DepositStatus.CALLBACK_RECEIVED.name,
                callbackPayloadJson = "{\"ResultCode\":0,\"ResultDesc\":\"Awaiting admin reconciliation\"}",
                isSimulated = true,
                createdAt = now - 2L * 3_600_000L
            )
        )
    }

    fun initialWithdrawals(): List<WithdrawalRequestEntity> {
        val now = System.currentTimeMillis()
        return listOf(
            WithdrawalRequestEntity(
                id = "WD_001",
                userId = DEMO_USER_ID,
                userName = "Wanjiku Kamau",
                mpesaPhone = "+254712345678",
                amountKes = 500.0,
                status = WithdrawalStatus.PENDING_APPROVAL.name,
                idempotencyKey = "IDEMP-WD-001",
                scheduledWindow = "Next Payout Window (Tuesday / Friday)",
                isSimulated = true,
                requestedAt = now - 18L * 3_600_000L
            ),
            WithdrawalRequestEntity(
                id = "WD_002",
                userId = DEMO_USER_ID,
                userName = "Wanjiku Kamau",
                mpesaPhone = "+254712345678",
                amountKes = 1_500.0,
                status = WithdrawalStatus.PAID.name,
                idempotencyKey = "IDEMP-WD-002",
                scheduledWindow = "Friday Payout Window",
                mpesaB2cReceipt = "SIM-B2C-4410QZ",
                isSimulated = true,
                requestedAt = now - 96L * 3_600_000L,
                processedAt = now - 90L * 3_600_000L,
                processedByAdmin = "FINANCE_DESK"
            )
        )
    }

    fun initialReferrals(): List<ReferralRecordEntity> = listOf(
        ReferralRecordEntity(
            id = "REF_001",
            referrerUserId = DEMO_USER_ID,
            referredUserId = "USR_DEMO_OMONDI",
            referredMemberName = "Brian Omondi",
            referredMemberId = "MX-KE-26-5104",
            referralCode = "MX-WANJ882",
            bonusAmountKes = 150.0,
            budgetSource = "Approved Marketing Budget (Never Member Deposits)",
            status = "CREDITED",
            createdAt = System.currentTimeMillis() - 10L * 86_400_000L
        )
    )

    fun initialNotifications(): List<NotificationEntity> {
        val now = System.currentTimeMillis()
        return listOf(
            NotificationEntity(
                id = "NOTIF_01",
                userId = DEMO_USER_ID,
                title = "Demo Mode Active",
                message = "Machinax is running in clearly labelled Demo Mode. All KSh balances and M-Pesa events are simulated until live Daraja credentials and contracts are enabled.",
                category = "COMPLIANCE",
                isRead = false,
                createdAt = now - 1L * 3_600_000L
            ),
            NotificationEntity(
                id = "NOTIF_02",
                userId = DEMO_USER_ID,
                title = "Verified Distribution Credited",
                message = "KSh 750.00 (simulated) was credited from verified machine revenue across 2 active contracts.",
                category = "DISTRIBUTION",
                isRead = false,
                createdAt = now - 3L * 3_600_000L
            ),
            NotificationEntity(
                id = "NOTIF_03",
                userId = DEMO_USER_ID,
                title = "Twice-Weekly Withdrawal Schedule",
                message = "Withdrawal requests are reviewed and processed on Tuesdays and Fridays. Minimum KSh 250.",
                category = "PAYOUT",
                isRead = true,
                createdAt = now - 24L * 3_600_000L
            )
        )
    }

    fun initialSupportTickets(): List<SupportTicketEntity> = listOf(
        SupportTicketEntity(
            id = "SUP_001",
            userId = DEMO_USER_ID,
            userName = "Wanjiku Kamau",
            subject = "Daraja M-Pesa Callback Verification",
            category = "Wallet & Deposits",
            message = "How long does server-side reconciliation take after an STK Push callback?",
            status = SupportTicketStatus.RESOLVED.name,
            adminReply = "In live operations, Daraja callbacks are verified within 30 seconds by our webhook signature & amount reconciler. In Demo Mode, you can trigger and verify simulated callbacks directly from Wallet or the Admin Console.",
            createdAt = System.currentTimeMillis() - 72L * 3_600_000L,
            updatedAt = System.currentTimeMillis() - 70L * 3_600_000L
        )
    )

    fun initialAnnouncements(): List<AnnouncementEntity> = listOf(
        AnnouncementEntity(
            id = "ANN_01",
            title = "Demo Sandbox & Legal Readiness Notice",
            body = "Balances and transactions are simulated for demonstration. Real M-Pesa deposits launch only after Daraja production keys, revenue contracts, and compliance approvals are active.",
            severity = "NOTICE",
            isActive = true,
            createdByAdmin = "System Compliance",
            createdAt = System.currentTimeMillis() - 12L * 3_600_000L
        )
    )

    fun initialAuditLogs(): List<AuditLogEntity> {
        val now = System.currentTimeMillis()
        return listOf(
            AuditLogEntity(
                id = "AUD_001",
                actorId = "SYSTEM",
                actorRole = "COMPLIANCE_ENGINE",
                action = "DEMO_MODE_INITIALIZED",
                targetEntity = "platform_config",
                details = "Platform initialized in Demo Mode with KSh 250 min withdrawal, KSh 350,000/day cap, Tue/Fri schedule.",
                checksum = SecurityUtils.sha256("AUD_001|DEMO_MODE_INITIALIZED"),
                createdAt = now - 14L * 86_400_000L
            ),
            AuditLogEntity(
                id = "AUD_002",
                actorId = DEMO_USER_ID,
                actorRole = "MEMBER",
                action = "MACHINE_CONTRACT_SIGNED",
                targetEntity = "UM_001",
                details = "Signed CNT-MX-2026-0194 for Agri-Cold Milk Chiller Node (KSh 7,500 simulated).",
                checksum = SecurityUtils.sha256("AUD_002|MACHINE_CONTRACT_SIGNED|UM_001"),
                createdAt = now - 6L * 86_400_000L
            )
        )
    }
}

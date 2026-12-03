package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.example.data.model.AccountVerificationStatus
import com.example.data.model.AdminAccountEntity
import com.example.data.model.AdminRole
import com.example.data.model.AnnouncementEntity
import com.example.data.model.AuditLogEntity
import com.example.data.model.DepositRequestEntity
import com.example.data.model.DepositStatus
import com.example.data.model.MachinePackageEntity
import com.example.data.model.PlatformConfigEntity
import com.example.data.model.SupportTicketEntity
import com.example.data.model.UserEntity
import com.example.data.model.WalletTransactionEntity
import com.example.data.model.WithdrawalRequestEntity
import com.example.data.model.WithdrawalStatus
import com.example.data.security.SecurityUtils
import com.example.ui.components.DemoModeBanner
import com.example.ui.components.ForestOutlineButton
import com.example.ui.components.HeroGradientCard
import com.example.ui.components.MachinaxCard
import com.example.ui.components.MachinaxTopBar
import com.example.ui.components.NeonPrimaryButton
import com.example.ui.components.PillTone
import com.example.ui.components.SectionHeader
import com.example.ui.components.StatusPill
import com.example.ui.theme.CrispWhite
import com.example.ui.theme.DeepForestBlack
import com.example.ui.theme.EmeraldAccent
import com.example.ui.theme.ErrorCoral
import com.example.ui.theme.ForestBorder
import com.example.ui.theme.ForestSurface
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.SoftSage
import com.example.ui.theme.WarningAmber
import com.example.ui.viewmodel.AdminDashboardMetrics

@Composable
fun AdminLoginScreen(
    adminCount: Int,
    isBusy: Boolean,
    onBack: () -> Unit,
    onClaimFirstAdmin: (String, String, String) -> Unit,
    onLoginAdmin: (String, String) -> Unit
) {
    var fullName by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = NeonGreen,
        unfocusedBorderColor = ForestBorder,
        focusedContainerColor = DeepForestBlack,
        unfocusedContainerColor = DeepForestBlack,
        focusedTextColor = CrispWhite,
        unfocusedTextColor = CrispWhite
    )

    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(
                title = "Admin Governance Portal",
                subtitle = "Role-Based Access Control",
                onBack = onBack
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            DemoModeBanner(isDemoMode = true)

            MachinaxCard(highlighted = true) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.AdminPanelSettings, contentDescription = null, tint = NeonGreen, modifier = Modifier.size(28.dp))
                    Spacer(Modifier.width(10.dp))
                    Column {
                        Text(
                            text = if (adminCount == 0) "First-Run Super Admin Setup" else "Admin Sign In",
                            style = MaterialTheme.typography.headlineSmall,
                            color = CrispWhite
                        )
                        Text(
                            text = if (adminCount == 0) {
                                "Claim the initial Super Admin credential for this device."
                            } else {
                                "Sign in with your provisioned Machinax admin credentials."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = SoftSage
                        )
                    }
                }
                Spacer(Modifier.height(14.dp))

                if (adminCount == 0) {
                    OutlinedTextField(
                        value = fullName,
                        onValueChange = { fullName = it },
                        label = { Text("Admin Full Name") },
                        singleLine = true,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth().testTag("admin_claim_name")
                    )
                    Spacer(Modifier.height(10.dp))
                }

                OutlinedTextField(
                    value = email,
                    onValueChange = { email = it },
                    label = { Text("Admin Email") },
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth().testTag("admin_email_input")
                )
                Spacer(Modifier.height(10.dp))
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text("Admin Password (min 8 chars)") },
                    visualTransformation = PasswordVisualTransformation(),
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth().testTag("admin_password_input")
                )
                Spacer(Modifier.height(14.dp))
                NeonPrimaryButton(
                    text = if (isBusy) "Authenticating..." else if (adminCount == 0) "Claim Super Admin & Enter" else "Sign In to Admin Dashboard",
                    onClick = {
                        if (adminCount == 0) {
                            onClaimFirstAdmin(fullName, email, password)
                        } else {
                            onLoginAdmin(email, password)
                        }
                    },
                    enabled = !isBusy,
                    modifier = Modifier.fillMaxWidth(),
                    testTag = "admin_submit_button"
                )
            }
        }
    }
}

@Composable
fun AdminDashboardScreen(
    admin: AdminAccountEntity,
    metrics: AdminDashboardMetrics,
    config: PlatformConfigEntity?,
    users: List<UserEntity>,
    machines: List<MachinePackageEntity>,
    deposits: List<DepositRequestEntity>,
    withdrawals: List<WithdrawalRequestEntity>,
    transactions: List<WalletTransactionEntity>,
    supportTickets: List<SupportTicketEntity>,
    announcements: List<AnnouncementEntity>,
    auditLogs: List<AuditLogEntity>,
    isBusy: Boolean,
    onBackToApp: () -> Unit,
    onLogoutAdmin: () -> Unit,
    onRunDistributionCycle: () -> Unit,
    onSimulateCallback: (String) -> Unit,
    onVerifyDeposit: (String) -> Unit,
    onFailDeposit: (String, String) -> Unit,
    onApproveWithdrawal: (String) -> Unit,
    onRejectWithdrawal: (String, String) -> Unit,
    onMarkWithdrawalPaid: (String, String) -> Unit,
    onUpdateMachine: (MachinePackageEntity, Double, Int, Double, Int, Boolean) -> Unit,
    onUpdateConfig: (PlatformConfigEntity) -> Unit,
    onToggleSuspendUser: (String, Boolean, String) -> Unit,
    onVerifyUserKyc: (String) -> Unit,
    onPublishAnnouncement: (String, String, String) -> Unit,
    onReplySupport: (SupportTicketEntity, String, Boolean) -> Unit,
    onCreateSecondaryAdmin: (String, String, AdminRole, String) -> Unit
) {
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    val tabs = listOf("Overview", "Treasury & Payouts", "Machines", "Users & Audit")

    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(
                title = "Admin Console",
                subtitle = "${admin.fullName} • ${admin.role}",
                onBack = onBackToApp,
                actions = {
                    IconButton(onClick = onLogoutAdmin, modifier = Modifier.testTag("admin_logout_button")) {
                        Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = "Admin Logout", tint = ErrorCoral)
                    }
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            ScrollableTabRow(
                selectedTabIndex = selectedTab,
                containerColor = DeepForestBlack,
                contentColor = NeonGreen,
                edgePadding = 12.dp
            ) {
                tabs.forEachIndexed { index, title ->
                    Tab(
                        selected = selectedTab == index,
                        onClick = { selectedTab = index },
                        text = { Text(title) }
                    )
                }
            }

            when (selectedTab) {
                0 -> AdminOverviewTab(
                    admin = admin,
                    metrics = metrics,
                    config = config,
                    isBusy = isBusy,
                    onRunDistributionCycle = onRunDistributionCycle,
                    onUpdateConfig = onUpdateConfig,
                    onCreateSecondaryAdmin = onCreateSecondaryAdmin
                )
                1 -> AdminTreasuryTab(
                    deposits = deposits,
                    withdrawals = withdrawals,
                    onSimulateCallback = onSimulateCallback,
                    onVerifyDeposit = onVerifyDeposit,
                    onFailDeposit = onFailDeposit,
                    onApproveWithdrawal = onApproveWithdrawal,
                    onRejectWithdrawal = onRejectWithdrawal,
                    onMarkWithdrawalPaid = onMarkWithdrawalPaid
                )
                2 -> AdminMachinesTab(
                    machines = machines,
                    announcements = announcements,
                    onUpdateMachine = onUpdateMachine,
                    onPublishAnnouncement = onPublishAnnouncement
                )
                3 -> AdminUsersAndAuditTab(
                    users = users,
                    transactions = transactions,
                    supportTickets = supportTickets,
                    auditLogs = auditLogs,
                    onToggleSuspendUser = onToggleSuspendUser,
                    onVerifyUserKyc = onVerifyUserKyc,
                    onReplySupport = onReplySupport
                )
            }
        }
    }
}

@Composable
private fun AdminOverviewTab(
    admin: AdminAccountEntity,
    metrics: AdminDashboardMetrics,
    config: PlatformConfigEntity?,
    isBusy: Boolean,
    onRunDistributionCycle: () -> Unit,
    onUpdateConfig: (PlatformConfigEntity) -> Unit,
    onCreateSecondaryAdmin: (String, String, AdminRole, String) -> Unit
) {
    val cfg = config ?: return
    var minWd by rememberSaveable(cfg.minWithdrawalKes) { mutableStateOf(cfg.minWithdrawalKes.toInt().toString()) }
    var maxDailyWd by rememberSaveable(cfg.maxPlatformDailyWithdrawalKes) { mutableStateOf(cfg.maxPlatformDailyWithdrawalKes.toInt().toString()) }
    var dayOne by rememberSaveable(cfg.withdrawalDayOne) { mutableStateOf(cfg.withdrawalDayOne) }
    var dayTwo by rememberSaveable(cfg.withdrawalDayTwo) { mutableStateOf(cfg.withdrawalDayTwo) }
    var revInput by rememberSaveable(cfg.verifiedBusinessRevenueKes) { mutableStateOf(cfg.verifiedBusinessRevenueKes.toInt().toString()) }
    var expInput by rememberSaveable(cfg.operatingExpensesKes) { mutableStateOf(cfg.operatingExpensesKes.toInt().toString()) }
    var budgetInput by rememberSaveable(cfg.marketingBudgetKes) { mutableStateOf(cfg.marketingBudgetKes.toInt().toString()) }
    var refBonusInput by rememberSaveable(cfg.referralBonusKes) { mutableStateOf(cfg.referralBonusKes.toInt().toString()) }

    var showNewAdminDialog by rememberSaveable { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { DemoModeBanner(isDemoMode = cfg.isDemoMode) }

        item {
            HeroGradientCard {
                Text("FINANCIAL HEALTH & REVENUE REPORTING", style = MaterialTheme.typography.labelMedium, color = NeonGreen)
                Spacer(Modifier.height(8.dp))
                DetailKeyValueRow("Registered / Verified Users", "${metrics.totalRegisteredUsers} / ${metrics.verifiedUsers}")
                DetailKeyValueRow("Machine Buyers / Active Contracts", "${metrics.machineBuyers} / ${metrics.activeInvestmentsCount}")
                DetailKeyValueRow("Total Machine Sales Volume", "${metrics.totalMachineSalesCount} (${SecurityUtils.formatKesCompact(metrics.totalMachineSalesVolumeKes)})")
                DetailKeyValueRow("Verified Deposit Payments", SecurityUtils.formatKesCompact(metrics.totalVerifiedInvestmentPaymentsKes))
                DetailKeyValueRow("Pending Deposits", "${metrics.pendingDepositsCount} (${SecurityUtils.formatKesCompact(metrics.pendingDepositsAmountKes)})", WarningAmber)
                DetailKeyValueRow("Withdrawal Queue (Pending / Approved)", "${metrics.pendingWithdrawalsCount} / ${metrics.approvedWithdrawalsCount}")
                DetailKeyValueRow("Completed Payouts", SecurityUtils.formatKesCompact(metrics.completedPayoutsKes), EmeraldAccent)
                DetailKeyValueRow("Verified Business Revenue", SecurityUtils.formatKesCompact(metrics.verifiedBusinessRevenueKes), NeonGreen)
                DetailKeyValueRow("Operating Expenses", SecurityUtils.formatKesCompact(metrics.operatingExpensesKes))
                DetailKeyValueRow("Net Verified Revenue", SecurityUtils.formatKesCompact(metrics.netRevenueKes), NeonGreen)
                DetailKeyValueRow("Outstanding Contract + Wallet Obligations", SecurityUtils.formatKesCompact(metrics.outstandingObligationsKes), WarningAmber)
                Spacer(Modifier.height(12.dp))
                NeonPrimaryButton(
                    text = if (isBusy) "Processing Cycle..." else "Run Verified Revenue Distribution Cycle",
                    onClick = onRunDistributionCycle,
                    enabled = !isBusy,
                    modifier = Modifier.fillMaxWidth(),
                    testTag = "admin_run_distribution"
                )
            }
        }

        item {
            MachinaxCard {
                Text("Configurable Financial & Payout Controls", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                Spacer(Modifier.height(10.dp))
                val colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = NeonGreen,
                    unfocusedBorderColor = ForestBorder,
                    focusedTextColor = CrispWhite,
                    unfocusedTextColor = CrispWhite
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = minWd,
                        onValueChange = { minWd = it.filter(Char::isDigit) },
                        label = { Text("Min WD (KSh)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        colors = colors,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = maxDailyWd,
                        onValueChange = { maxDailyWd = it.filter(Char::isDigit) },
                        label = { Text("Daily Cap (KSh)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        colors = colors,
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = dayOne,
                        onValueChange = { dayOne = it },
                        label = { Text("Payout Day 1") },
                        colors = colors,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = dayTwo,
                        onValueChange = { dayTwo = it },
                        label = { Text("Payout Day 2") },
                        colors = colors,
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = revInput,
                        onValueChange = { revInput = it.filter(Char::isDigit) },
                        label = { Text("Verified Revenue") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        colors = colors,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = expInput,
                        onValueChange = { expInput = it.filter(Char::isDigit) },
                        label = { Text("Expenses") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        colors = colors,
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = budgetInput,
                        onValueChange = { budgetInput = it.filter(Char::isDigit) },
                        label = { Text("Marketing Budget") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        colors = colors,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = refBonusInput,
                        onValueChange = { refBonusInput = it.filter(Char::isDigit) },
                        label = { Text("Referral Bonus") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        colors = colors,
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(Modifier.height(12.dp))
                NeonPrimaryButton(
                    text = "Save Platform Configuration",
                    onClick = {
                        onUpdateConfig(
                            cfg.copy(
                                minWithdrawalKes = minWd.toDoubleOrNull() ?: cfg.minWithdrawalKes,
                                maxPlatformDailyWithdrawalKes = maxDailyWd.toDoubleOrNull() ?: cfg.maxPlatformDailyWithdrawalKes,
                                withdrawalDayOne = dayOne.ifBlank { "Tuesday" },
                                withdrawalDayTwo = dayTwo.ifBlank { "Friday" },
                                verifiedBusinessRevenueKes = revInput.toDoubleOrNull() ?: cfg.verifiedBusinessRevenueKes,
                                operatingExpensesKes = expInput.toDoubleOrNull() ?: cfg.operatingExpensesKes,
                                marketingBudgetKes = budgetInput.toDoubleOrNull() ?: cfg.marketingBudgetKes,
                                referralBonusKes = refBonusInput.toDoubleOrNull() ?: cfg.referralBonusKes
                            )
                        )
                    },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        if (admin.role == AdminRole.SUPER_ADMIN.name) {
            item {
                ForestOutlineButton(
                    text = "Provision Role-Based Admin Account",
                    onClick = { showNewAdminDialog = true },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }

    if (showNewAdminDialog) {
        CreateAdminDialog(
            onDismiss = { showNewAdminDialog = false },
            onConfirm = { name, email, role, pwd ->
                onCreateSecondaryAdmin(name, email, role, pwd)
                showNewAdminDialog = false
            }
        )
    }
}

@Composable
private fun AdminTreasuryTab(
    deposits: List<DepositRequestEntity>,
    withdrawals: List<WithdrawalRequestEntity>,
    onSimulateCallback: (String) -> Unit,
    onVerifyDeposit: (String) -> Unit,
    onFailDeposit: (String, String) -> Unit,
    onApproveWithdrawal: (String) -> Unit,
    onRejectWithdrawal: (String, String) -> Unit,
    onMarkWithdrawalPaid: (String, String) -> Unit
) {
    var rejectTargetId by rememberSaveable { mutableStateOf<String?>(null) }
    var rejectReason by rememberSaveable { mutableStateOf("") }
    var paidTargetId by rememberSaveable { mutableStateOf<String?>(null) }
    var b2cReceipt by rememberSaveable { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { SectionHeader(title = "Withdrawal Requests (${withdrawals.size})") }
        items(withdrawals, key = { it.id }) { wd ->
            MachinaxCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${wd.userName} • ${SecurityUtils.formatKes(wd.amountKes)}", style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                        Text("${wd.id} • ${wd.mpesaPhone}", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                    }
                    StatusPill(label = wd.status.replace("_", " "), tone = PillTone.NEON)
                }
                Spacer(Modifier.height(8.dp))
                when (wd.status) {
                    WithdrawalStatus.PENDING_APPROVAL.name -> {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            NeonPrimaryButton(
                                text = "Approve",
                                onClick = { onApproveWithdrawal(wd.id) },
                                modifier = Modifier.weight(1f)
                            )
                            ForestOutlineButton(
                                text = "Reject",
                                onClick = {
                                    rejectTargetId = wd.id
                                    rejectReason = ""
                                },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                    WithdrawalStatus.APPROVED.name -> {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            NeonPrimaryButton(
                                text = "Mark Paid (B2C)",
                                onClick = {
                                    paidTargetId = wd.id
                                    b2cReceipt = "SIM-B2C-${(100000..999999).random()}"
                                },
                                modifier = Modifier.weight(1f)
                            )
                            ForestOutlineButton(
                                text = "Reject",
                                onClick = {
                                    rejectTargetId = wd.id
                                    rejectReason = ""
                                },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                    WithdrawalStatus.PAID.name -> {
                        Text("Paid • Receipt: ${wd.mpesaB2cReceipt}", style = MaterialTheme.typography.labelSmall, color = NeonGreen)
                    }
                    else -> {
                        Text("Rejected: ${wd.rejectionReason}", style = MaterialTheme.typography.bodySmall, color = ErrorCoral)
                    }
                }
            }
        }

        item { SectionHeader(title = "Deposit Reconciliation (${deposits.size})") }
        items(deposits, key = { it.id }) { dep ->
            MachinaxCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${dep.userName} • ${SecurityUtils.formatKes(dep.amountKes)}", style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                        Text("${dep.checkoutRequestId} • ${dep.mpesaPhone}", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                    }
                    StatusPill(label = dep.status.replace("_", " "), tone = PillTone.AMBER)
                }
                if (dep.status == DepositStatus.STK_PUSH_SENT.name) {
                    Spacer(Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        ForestOutlineButton("Sim Callback", { onSimulateCallback(dep.id) }, Modifier.weight(1f))
                        ForestOutlineButton("Fail", { onFailDeposit(dep.id, "Admin marked timeout") }, Modifier.weight(1f))
                    }
                } else if (dep.status == DepositStatus.CALLBACK_RECEIVED.name) {
                    Spacer(Modifier.height(8.dp))
                    NeonPrimaryButton("Verify & Credit", { onVerifyDeposit(dep.id) }, Modifier.fillMaxWidth())
                }
            }
        }
    }

    if (rejectTargetId != null) {
        AlertDialog(
            onDismissRequest = { rejectTargetId = null },
            containerColor = ForestSurface,
            title = { Text("Reject Withdrawal", color = CrispWhite) },
            text = {
                OutlinedTextField(
                    value = rejectReason,
                    onValueChange = { rejectReason = it },
                    label = { Text("Mandatory rejection reason") },
                    colors = OutlinedTextFieldDefaults.colors(focusedTextColor = CrispWhite, unfocusedTextColor = CrispWhite)
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    rejectTargetId?.let { onRejectWithdrawal(it, rejectReason) }
                    rejectTargetId = null
                }) { Text("Reject & Refund", color = ErrorCoral) }
            },
            dismissButton = {
                TextButton(onClick = { rejectTargetId = null }) { Text("Cancel", color = SoftSage) }
            }
        )
    }

    if (paidTargetId != null) {
        AlertDialog(
            onDismissRequest = { paidTargetId = null },
            containerColor = ForestSurface,
            title = { Text("Confirm M-Pesa B2C Payout", color = CrispWhite) },
            text = {
                OutlinedTextField(
                    value = b2cReceipt,
                    onValueChange = { b2cReceipt = it },
                    label = { Text("M-Pesa B2C Receipt Code") },
                    colors = OutlinedTextFieldDefaults.colors(focusedTextColor = CrispWhite, unfocusedTextColor = CrispWhite)
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    paidTargetId?.let { onMarkWithdrawalPaid(it, b2cReceipt) }
                    paidTargetId = null
                }) { Text("Mark Paid", color = NeonGreen) }
            },
            dismissButton = {
                TextButton(onClick = { paidTargetId = null }) { Text("Cancel", color = SoftSage) }
            }
        )
    }
}

@Composable
private fun AdminMachinesTab(
    machines: List<MachinePackageEntity>,
    announcements: List<AnnouncementEntity>,
    onUpdateMachine: (MachinePackageEntity, Double, Int, Double, Int, Boolean) -> Unit,
    onPublishAnnouncement: (String, String, String) -> Unit
) {
    var editingMachine by remember { mutableStateOf<MachinePackageEntity?>(null) }
    var annTitle by rememberSaveable { mutableStateOf("") }
    var annBody by rememberSaveable { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            MachinaxCard {
                Text("Publish Platform Announcement", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(
                    value = annTitle,
                    onValueChange = { annTitle = it },
                    label = { Text("Announcement Title") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(focusedTextColor = CrispWhite, unfocusedTextColor = CrispWhite),
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(
                    value = annBody,
                    onValueChange = { annBody = it },
                    label = { Text("Message (${announcements.size} existing)") },
                    colors = OutlinedTextFieldDefaults.colors(focusedTextColor = CrispWhite, unfocusedTextColor = CrispWhite),
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.height(8.dp))
                NeonPrimaryButton(
                    text = "Publish Announcement",
                    onClick = {
                        onPublishAnnouncement(annTitle, annBody, "NOTICE")
                        annTitle = ""
                        annBody = ""
                    },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item { SectionHeader(title = "Manage Machine Packages (${machines.size})") }
        items(machines, key = { it.id }) { m ->
            MachinaxCard(onClick = { editingMachine = m }) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${m.name} (${m.code})", style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                        Text(
                            "${SecurityUtils.formatKesCompact(m.purchasePriceKes)} • ${m.durationDays}d • Est. ${SecurityUtils.formatKesCompact(m.estimatedTotalPayoutKes)} • ${m.availableUnits} units",
                            style = MaterialTheme.typography.bodySmall,
                            color = SoftSage
                        )
                    }
                    StatusPill(
                        label = if (m.isActive) "ACTIVE" else "PAUSED",
                        tone = if (m.isActive) PillTone.EMERALD else PillTone.CORAL
                    )
                }
            }
        }
    }

    editingMachine?.let { m ->
        EditMachineDialog(
            machine = m,
            onDismiss = { editingMachine = null },
            onSave = { price, days, payout, units, active ->
                onUpdateMachine(m, price, days, payout, units, active)
                editingMachine = null
            }
        )
    }
}

@Composable
private fun AdminUsersAndAuditTab(
    users: List<UserEntity>,
    transactions: List<WalletTransactionEntity>,
    supportTickets: List<SupportTicketEntity>,
    auditLogs: List<AuditLogEntity>,
    onToggleSuspendUser: (String, Boolean, String) -> Unit,
    onVerifyUserKyc: (String) -> Unit,
    onReplySupport: (SupportTicketEntity, String, Boolean) -> Unit
) {
    var search by rememberSaveable { mutableStateOf("") }
    var replyTicket by remember { mutableStateOf<SupportTicketEntity?>(null) }
    var replyText by rememberSaveable { mutableStateOf("") }

    val q = search.trim().lowercase()
    val filteredUsers = users.filter {
        q.isEmpty() || it.fullName.lowercase().contains(q) || it.memberId.lowercase().contains(q) || it.email.lowercase().contains(q)
    }
    val filteredTx = transactions.filter {
        q.isEmpty() || it.referenceCode.lowercase().contains(q) || it.description.lowercase().contains(q)
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            OutlinedTextField(
                value = search,
                onValueChange = { search = it },
                placeholder = { Text("Search users, member IDs, or transactions...") },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = NeonGreen) },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = NeonGreen,
                    unfocusedBorderColor = ForestBorder,
                    focusedTextColor = CrispWhite,
                    unfocusedTextColor = CrispWhite
                ),
                modifier = Modifier.fillMaxWidth()
            )
        }

        item { SectionHeader(title = "Users & Amounts Invested (${filteredUsers.size})") }
        items(filteredUsers, key = { it.id }) { u ->
            MachinaxCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${u.fullName} (${u.memberId})", style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                        Text("${u.email} • ${u.phoneNumber}", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                        Text(
                            "Invested: ${SecurityUtils.formatKesCompact(u.totalInvestedKes)} • Balance: ${SecurityUtils.formatKesCompact(u.availableBalanceKes)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = NeonGreen
                        )
                    }
                    StatusPill(
                        label = if (u.isSuspended) "SUSPENDED" else u.verificationStatus,
                        tone = if (u.isSuspended) PillTone.CORAL else PillTone.EMERALD
                    )
                }
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (u.verificationStatus != AccountVerificationStatus.VERIFIED.name) {
                        ForestOutlineButton("Verify KYC", { onVerifyUserKyc(u.id) }, Modifier.weight(1f))
                    }
                    ForestOutlineButton(
                        text = if (u.isSuspended) "Reactivate" else "Suspend",
                        onClick = {
                            onToggleSuspendUser(u.id, !u.isSuspended, if (!u.isSuspended) "Admin compliance hold" else "")
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        if (supportTickets.isNotEmpty()) {
            item { SectionHeader(title = "Support Tickets (${supportTickets.size})") }
            items(supportTickets, key = { it.id }) { ticket ->
                MachinaxCard(onClick = {
                    replyTicket = ticket
                    replyText = ticket.adminReply
                }) {
                    Text("${ticket.userName}: ${ticket.subject}", style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                    Text(ticket.message, style = MaterialTheme.typography.bodySmall, color = SoftSage)
                    Spacer(Modifier.height(4.dp))
                    StatusPill(label = ticket.status, tone = PillTone.AMBER)
                }
            }
        }

        item { SectionHeader(title = "Searchable Transactions (${filteredTx.size})") }
        items(filteredTx.take(15), key = { it.id }) { tx ->
            TransactionRowCard(tx)
        }

        item { SectionHeader(title = "Immutable Audit Logs (${auditLogs.size})") }
        items(auditLogs.take(20), key = { it.id }) { log ->
            MachinaxCard(contentPadding = PaddingValues(12.dp)) {
                Text("${log.action} • ${log.actorRole}", style = MaterialTheme.typography.labelMedium, color = NeonGreen)
                Text(log.details, style = MaterialTheme.typography.bodySmall, color = CrispWhite)
                Text("${SecurityUtils.formatDateTime(log.createdAt)} • sha256:${log.checksum.take(12)}", style = MaterialTheme.typography.labelSmall, color = SoftSage)
            }
        }
    }

    replyTicket?.let { ticket ->
        AlertDialog(
            onDismissRequest = { replyTicket = null },
            containerColor = ForestSurface,
            title = { Text("Reply to ${ticket.userName}", color = CrispWhite) },
            text = {
                OutlinedTextField(
                    value = replyText,
                    onValueChange = { replyText = it },
                    label = { Text("Admin response") },
                    colors = OutlinedTextFieldDefaults.colors(focusedTextColor = CrispWhite, unfocusedTextColor = CrispWhite)
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    onReplySupport(ticket, replyText, true)
                    replyTicket = null
                }) { Text("Resolve", color = NeonGreen) }
            },
            dismissButton = {
                TextButton(onClick = { replyTicket = null }) { Text("Cancel", color = SoftSage) }
            }
        )
    }
}

@Composable
private fun EditMachineDialog(
    machine: MachinePackageEntity,
    onDismiss: () -> Unit,
    onSave: (Double, Int, Double, Int, Boolean) -> Unit
) {
    var price by remember { mutableStateOf(machine.purchasePriceKes.toInt().toString()) }
    var days by remember { mutableStateOf(machine.durationDays.toString()) }
    var payout by remember { mutableStateOf(machine.estimatedTotalPayoutKes.toInt().toString()) }
    var units by remember { mutableStateOf(machine.availableUnits.toString()) }
    var active by remember { mutableStateOf(machine.isActive) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = ForestSurface,
        title = { Text("Configure ${machine.name}", color = CrispWhite) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                val colors = OutlinedTextFieldDefaults.colors(focusedTextColor = CrispWhite, unfocusedTextColor = CrispWhite)
                OutlinedTextField(value = price, onValueChange = { price = it.filter(Char::isDigit) }, label = { Text("Price (KSh)") }, colors = colors)
                OutlinedTextField(value = days, onValueChange = { days = it.filter(Char::isDigit) }, label = { Text("Duration (Days)") }, colors = colors)
                OutlinedTextField(value = payout, onValueChange = { payout = it.filter(Char::isDigit) }, label = { Text("Estimated Total Payout (KSh)") }, colors = colors)
                OutlinedTextField(value = units, onValueChange = { units = it.filter(Char::isDigit) }, label = { Text("Available Units") }, colors = colors)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                    Text("Package Active", color = CrispWhite)
                    Switch(
                        checked = active,
                        onCheckedChange = { active = it },
                        colors = SwitchDefaults.colors(checkedThumbColor = ObsidianBlack, checkedTrackColor = NeonGreen)
                    )
                }
            }
        },
        confirmButton = {
            TextButton(onClick = {
                onSave(
                    price.toDoubleOrNull() ?: machine.purchasePriceKes,
                    days.toIntOrNull() ?: machine.durationDays,
                    payout.toDoubleOrNull() ?: machine.estimatedTotalPayoutKes,
                    units.toIntOrNull() ?: machine.availableUnits,
                    active
                )
            }) { Text("Save", color = NeonGreen) }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel", color = SoftSage) }
        }
    )
}

@Composable
private fun CreateAdminDialog(
    onDismiss: () -> Unit,
    onConfirm: (String, String, AdminRole, String) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var role by remember { mutableStateOf(AdminRole.FINANCE_ADMIN) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = ForestSurface,
        title = { Text("Provision Role-Based Admin", color = CrispWhite) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                val colors = OutlinedTextFieldDefaults.colors(focusedTextColor = CrispWhite, unfocusedTextColor = CrispWhite)
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Full Name") }, colors = colors)
                OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email") }, colors = colors)
                OutlinedTextField(value = password, onValueChange = { password = it }, label = { Text("Password (min 8 chars)") }, visualTransformation = PasswordVisualTransformation(), colors = colors)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(AdminRole.FINANCE_ADMIN, AdminRole.OPERATIONS_ADMIN).forEach { r ->
                        ForestOutlineButton(
                            text = if (r == role) "✓ ${r.label}" else r.label,
                            onClick = { role = r },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = { onConfirm(name, email, role, password) }) {
                Text("Create Admin", color = NeonGreen)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel", color = SoftSage) }
        }
    )
}

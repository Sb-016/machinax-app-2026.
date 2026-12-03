package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.model.AccountVerificationStatus
import com.example.data.model.DepositRequestEntity
import com.example.data.model.DepositStatus
import com.example.data.model.PlatformConfigEntity
import com.example.data.model.UserEntity
import com.example.data.model.WalletTransactionEntity
import com.example.data.model.WithdrawalRequestEntity
import com.example.data.model.WithdrawalStatus
import com.example.data.network.DarajaIntegrationReadiness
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
import com.example.ui.theme.ErrorCoral
import com.example.ui.theme.ForestBorder
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.SoftSage
import com.example.ui.theme.WarningAmber

@Composable
fun WalletScreen(
    user: UserEntity,
    config: PlatformConfigEntity?,
    darajaReadiness: DarajaIntegrationReadiness,
    deposits: List<DepositRequestEntity>,
    withdrawals: List<WithdrawalRequestEntity>,
    transactions: List<WalletTransactionEntity>,
    onOpenDeposit: () -> Unit,
    onOpenWithdraw: () -> Unit,
    onOpenCalculator: () -> Unit,
    onOpenFullTransactions: () -> Unit,
    onSimulateCallback: (String) -> Unit,
    onVerifyDeposit: (String) -> Unit
) {
    var showDarajaSpecs by rememberSaveable { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBlack),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text("Machinax Wallet", style = MaterialTheme.typography.headlineMedium, color = CrispWhite)
                    Text("M-Pesa Daraja Architecture & Ledger", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                }
                StatusPill(label = "DEMO MODE", tone = PillTone.AMBER)
            }
        }

        item {
            DemoModeBanner(isDemoMode = config?.isDemoMode ?: true)
        }

        item {
            HeroGradientCard {
                Text("AVAILABLE SIMULATED BALANCE", style = MaterialTheme.typography.labelMedium, color = SoftSage)
                Spacer(Modifier.height(4.dp))
                Text(
                    text = SecurityUtils.formatKes(user.availableBalanceKes),
                    style = MaterialTheme.typography.displayLarge,
                    color = CrispWhite
                )
                Spacer(Modifier.height(10.dp))
                DetailKeyValueRow("Pending Withdrawal Hold", SecurityUtils.formatKes(user.pendingBalanceKes), WarningAmber)
                DetailKeyValueRow("Total Verified Deposits", SecurityUtils.formatKes(user.verifiedDepositsKes))
                DetailKeyValueRow("Total Distributions", SecurityUtils.formatKes(user.totalDistributionsKes), NeonGreen)
                DetailKeyValueRow("Total Paid Withdrawals", SecurityUtils.formatKes(user.totalWithdrawalsKes))

                Spacer(Modifier.height(14.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    NeonPrimaryButton(
                        text = "Deposit (M-Pesa)",
                        onClick = onOpenDeposit,
                        modifier = Modifier.weight(1f),
                        testTag = "wallet_deposit_button"
                    )
                    ForestOutlineButton(
                        text = "Withdraw",
                        onClick = onOpenWithdraw,
                        modifier = Modifier.weight(1f),
                        testTag = "wallet_withdraw_button"
                    )
                }
            }
        }

        // Daraja Architecture Overview Card
        item {
            MachinaxCard(onClick = { showDarajaSpecs = !showDarajaSpecs }) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Icon(Icons.Default.Security, contentDescription = null, tint = NeonGreen)
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text("Safaricom Daraja M-Pesa Pipeline", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                            Text(darajaReadiness.environmentLabel, style = MaterialTheme.typography.labelSmall, color = WarningAmber)
                        }
                    }
                    Icon(
                        imageVector = if (showDarajaSpecs) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                        contentDescription = "Toggle Daraja details",
                        tint = SoftSage
                    )
                }
                AnimatedVisibility(visible = showDarajaSpecs) {
                    Column(modifier = Modifier.padding(top = 10.dp)) {
                        HorizontalDivider(color = ForestBorder)
                        Spacer(Modifier.height(8.dp))
                        Text("STK Push: ${darajaReadiness.stkEndpoint}", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                        Spacer(Modifier.height(4.dp))
                        Text("B2C Payout: ${darajaReadiness.b2cEndpoint}", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                        Spacer(Modifier.height(4.dp))
                        Text("Verification: ${darajaReadiness.callbackContract}", style = MaterialTheme.typography.bodySmall, color = CrispWhite)
                        Spacer(Modifier.height(4.dp))
                        Text(
                            "Live Keys Configured: ${if (darajaReadiness.isLiveCredentialsConfigured) "Yes" else "No (Demo Sandbox Active — Real deposits blocked)"}",
                            style = MaterialTheme.typography.labelSmall,
                            color = WarningAmber
                        )
                    }
                }
            }
        }

        item {
            MachinaxCard(onClick = onOpenCalculator) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Calculate, contentDescription = null, tint = NeonGreen)
                    Spacer(Modifier.width(10.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Earnings Calculator", style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                        Text("Model capital vs. illustrative daily distributions", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                    }
                }
            }
        }

        if (deposits.isNotEmpty()) {
            item { SectionHeader(title = "M-Pesa Deposit Verification Queue") }
            items(deposits.take(4), key = { it.id }) { dep ->
                DepositQueueCard(
                    deposit = dep,
                    onSimulateCallback = { onSimulateCallback(dep.id) },
                    onVerifyDeposit = { onVerifyDeposit(dep.id) }
                )
            }
        }

        if (withdrawals.isNotEmpty()) {
            item { SectionHeader(title = "Withdrawal Requests") }
            items(withdrawals.take(4), key = { it.id }) { wd ->
                WithdrawalStatusCard(wd)
            }
        }

        item {
            SectionHeader(
                title = "Immutable Ledger",
                actionText = "All (${transactions.size})",
                onActionClick = onOpenFullTransactions
            )
        }

        items(transactions.take(6), key = { it.id }) { tx ->
            TransactionRowCard(tx)
        }

        item { Spacer(Modifier.height(12.dp)) }
    }
}

@Composable
fun DepositQueueCard(
    deposit: DepositRequestEntity,
    onSimulateCallback: () -> Unit,
    onVerifyDeposit: () -> Unit
) {
    val tone = when (deposit.status) {
        DepositStatus.VERIFIED_CREDITED.name -> PillTone.EMERALD
        DepositStatus.CALLBACK_RECEIVED.name -> PillTone.NEON
        DepositStatus.STK_PUSH_SENT.name -> PillTone.AMBER
        else -> PillTone.CORAL
    }
    MachinaxCard {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(SecurityUtils.formatKes(deposit.amountKes), style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                Text("${deposit.checkoutRequestId} • ${SecurityUtils.maskPhone(deposit.mpesaPhone)}", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                if (deposit.mpesaReceiptNumber.isNotBlank()) {
                    Text("Receipt: ${deposit.mpesaReceiptNumber}", style = MaterialTheme.typography.labelSmall, color = NeonGreen)
                }
            }
            StatusPill(label = deposit.status.replace("_", " "), tone = tone)
        }
        if (deposit.status == DepositStatus.STK_PUSH_SENT.name) {
            Spacer(Modifier.height(10.dp))
            ForestOutlineButton(
                text = "Demo: Simulate Daraja Callback",
                onClick = onSimulateCallback,
                modifier = Modifier.fillMaxWidth(),
                testTag = "simulate_callback_${deposit.id}"
            )
        } else if (deposit.status == DepositStatus.CALLBACK_RECEIVED.name) {
            Spacer(Modifier.height(10.dp))
            NeonPrimaryButton(
                text = "Verify Callback & Credit Wallet",
                onClick = onVerifyDeposit,
                modifier = Modifier.fillMaxWidth(),
                testTag = "verify_deposit_${deposit.id}"
            )
        }
    }
}

@Composable
fun WithdrawalStatusCard(wd: WithdrawalRequestEntity) {
    val tone = when (wd.status) {
        WithdrawalStatus.PAID.name -> PillTone.EMERALD
        WithdrawalStatus.APPROVED.name -> PillTone.NEON
        WithdrawalStatus.PENDING_APPROVAL.name -> PillTone.AMBER
        else -> PillTone.CORAL
    }
    MachinaxCard {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(SecurityUtils.formatKes(wd.amountKes), style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                Text("${wd.id} • ${SecurityUtils.maskPhone(wd.mpesaPhone)}", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                Text(wd.scheduledWindow, style = MaterialTheme.typography.bodySmall, color = SoftSage)
                if (wd.mpesaB2cReceipt.isNotBlank()) {
                    Text("B2C Receipt: ${wd.mpesaB2cReceipt}", style = MaterialTheme.typography.labelSmall, color = NeonGreen)
                }
                if (wd.rejectionReason.isNotBlank()) {
                    Text("Reason: ${wd.rejectionReason}", style = MaterialTheme.typography.bodySmall, color = ErrorCoral)
                }
            }
            StatusPill(label = wd.status.replace("_", " "), tone = tone)
        }
    }
}

@Composable
fun DepositScreen(
    user: UserEntity,
    deposits: List<DepositRequestEntity>,
    isBusy: Boolean,
    onBack: () -> Unit,
    onInitiateStkPush: (Double, String) -> Unit,
    onSimulateCallback: (String) -> Unit,
    onVerifyDeposit: (String) -> Unit
) {
    var amountInput by rememberSaveable { mutableStateOf("1000") }
    var phoneInput by rememberSaveable { mutableStateOf(user.mpesaNumber) }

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
                title = "M-Pesa Deposit (Daraja)",
                subtitle = "Demo STK Push & Server Verification",
                onBack = onBack
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            DemoModeBanner(isDemoMode = true)

            MachinaxCard(highlighted = true) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.PhoneAndroid, contentDescription = null, tint = NeonGreen)
                    Spacer(Modifier.width(8.dp))
                    Text("Safaricom M-Pesa STK Push", style = MaterialTheme.typography.titleLarge, color = CrispWhite)
                }
                Spacer(Modifier.height(6.dp))
                Text(
                    "Deposits never auto-credit blindly. Each request enters STK_PUSH_SENT, requires a verified Daraja callback, and credits only after server/admin reconciliation.",
                    style = MaterialTheme.typography.bodySmall,
                    color = SoftSage
                )
                Spacer(Modifier.height(14.dp))
                OutlinedTextField(
                    value = phoneInput,
                    onValueChange = { phoneInput = it },
                    label = { Text("Safaricom M-Pesa Number (+254 / 07XX)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("deposit_phone_input")
                )
                Spacer(Modifier.height(10.dp))
                OutlinedTextField(
                    value = amountInput,
                    onValueChange = { amountInput = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Amount in KSh (Min 100 • Max 150,000)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("deposit_amount_input")
                )
                Spacer(Modifier.height(14.dp))
                NeonPrimaryButton(
                    text = if (isBusy) "Sending STK Request..." else "Initiate Demo STK Push",
                    onClick = {
                        val amt = amountInput.toDoubleOrNull() ?: 0.0
                        onInitiateStkPush(amt, phoneInput)
                    },
                    enabled = !isBusy,
                    modifier = Modifier.fillMaxWidth(),
                    testTag = "deposit_stk_submit"
                )
            }

            if (deposits.isNotEmpty()) {
                SectionHeader(title = "Recent Deposit Pipeline")
                deposits.take(5).forEach { dep ->
                    DepositQueueCard(
                        deposit = dep,
                        onSimulateCallback = { onSimulateCallback(dep.id) },
                        onVerifyDeposit = { onVerifyDeposit(dep.id) }
                    )
                }
            }
        }
    }
}

@Composable
fun WithdrawScreen(
    user: UserEntity,
    config: PlatformConfigEntity?,
    withdrawals: List<WithdrawalRequestEntity>,
    isBusy: Boolean,
    onBack: () -> Unit,
    onSubmitWithdrawal: (Double, String, String) -> Unit
) {
    val minWd = config?.minWithdrawalKes ?: 250.0
    val maxDaily = config?.maxPlatformDailyWithdrawalKes ?: 350_000.0
    val dayOne = config?.withdrawalDayOne ?: "Tuesday"
    val dayTwo = config?.withdrawalDayTwo ?: "Friday"

    var amountInput by rememberSaveable { mutableStateOf("") }
    var phoneInput by rememberSaveable { mutableStateOf(user.mpesaNumber) }
    var idempotencyKey by rememberSaveable { mutableStateOf(SecurityUtils.generateId("IDEMP")) }

    val hasActiveRequest = withdrawals.any {
        it.status == WithdrawalStatus.PENDING_APPROVAL.name || it.status == WithdrawalStatus.APPROVED.name
    }
    val isVerified = user.verificationStatus == AccountVerificationStatus.VERIFIED.name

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
                title = "Withdraw to M-Pesa",
                subtitle = "$dayOne & $dayTwo Payout Schedule",
                onBack = onBack
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            DemoModeBanner(isDemoMode = config?.isDemoMode ?: true)

            HeroGradientCard {
                Text("AVAILABLE FOR WITHDRAWAL", style = MaterialTheme.typography.labelMedium, color = SoftSage)
                Spacer(Modifier.height(4.dp))
                Text(SecurityUtils.formatKes(user.availableBalanceKes), style = MaterialTheme.typography.displaySmall, color = CrispWhite)
                Spacer(Modifier.height(10.dp))
                DetailKeyValueRow("Minimum Withdrawal", SecurityUtils.formatKesCompact(minWd))
                DetailKeyValueRow("Platform Daily Cap", SecurityUtils.formatKesCompact(maxDaily))
                DetailKeyValueRow("Payout Days", "$dayOne & $dayTwo", NeonGreen)
                DetailKeyValueRow("Registered M-Pesa", SecurityUtils.maskPhone(user.mpesaNumber))
            }

            if (!isVerified) {
                MachinaxCard {
                    Text("Verification Required", style = MaterialTheme.typography.titleMedium, color = WarningAmber)
                    Text("Complete account verification in Profile before submitting a withdrawal request.", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                }
            }

            if (hasActiveRequest) {
                MachinaxCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Schedule, contentDescription = null, tint = WarningAmber)
                        Spacer(Modifier.width(8.dp))
                        Text(
                            "Duplicate Protection Active: You already have a pending/approved withdrawal awaiting disbursement.",
                            style = MaterialTheme.typography.bodySmall,
                            color = WarningAmber
                        )
                    }
                }
            }

            MachinaxCard {
                OutlinedTextField(
                    value = amountInput,
                    onValueChange = { amountInput = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Withdrawal Amount (Min ${SecurityUtils.formatKesCompact(minWd)})") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("withdraw_amount_input")
                )
                Spacer(Modifier.height(10.dp))
                OutlinedTextField(
                    value = phoneInput,
                    onValueChange = { phoneInput = it },
                    label = { Text("Registered M-Pesa Number") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("withdraw_phone_input")
                )
                Spacer(Modifier.height(8.dp))
                Text(
                    "Idempotency Token: $idempotencyKey (prevents double requests)",
                    style = MaterialTheme.typography.labelSmall,
                    color = SoftSage
                )
                Spacer(Modifier.height(14.dp))
                NeonPrimaryButton(
                    text = if (isBusy) "Submitting Request..." else "Submit Withdrawal Request",
                    onClick = {
                        val amt = amountInput.toDoubleOrNull() ?: 0.0
                        onSubmitWithdrawal(amt, phoneInput, idempotencyKey)
                        idempotencyKey = SecurityUtils.generateId("IDEMP")
                    },
                    enabled = !isBusy && isVerified && !hasActiveRequest,
                    modifier = Modifier.fillMaxWidth(),
                    testTag = "withdraw_submit_button"
                )
            }

            if (withdrawals.isNotEmpty()) {
                SectionHeader(title = "Your Withdrawal History")
                withdrawals.forEach { wd ->
                    WithdrawalStatusCard(wd)
                }
            }
        }
    }
}

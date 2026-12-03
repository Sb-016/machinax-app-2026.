package com.example.ui.screens

import android.content.Intent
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.HelpOutline
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.example.data.model.AccountVerificationStatus
import com.example.data.model.NotificationEntity
import com.example.data.model.PlatformConfigEntity
import com.example.data.model.ReferralRecordEntity
import com.example.data.model.SupportTicketEntity
import com.example.data.model.UserEntity
import com.example.data.model.WalletTransactionEntity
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
import com.example.ui.theme.ForestSurfaceElevated
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.SoftSage
import com.example.ui.theme.WarningAmber

@Composable
fun ProfileScreen(
    user: UserEntity,
    unreadNotificationsCount: Int,
    onOpenVerification: () -> Unit,
    onOpenSecurity: () -> Unit,
    onOpenTransactions: () -> Unit,
    onOpenReferrals: () -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenSupport: () -> Unit,
    onOpenLegal: () -> Unit,
    onOpenAdminPortal: () -> Unit,
    onUpdateMpesaNumber: (String) -> Unit,
    onLogout: () -> Unit
) {
    var editingMpesa by rememberSaveable { mutableStateOf(false) }
    var mpesaInput by rememberSaveable(user.mpesaNumber) { mutableStateOf(user.mpesaNumber) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBlack),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            HeroGradientCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Surface(
                        shape = CircleShape,
                        color = NeonGreen.copy(alpha = 0.2f),
                        modifier = Modifier.size(56.dp)
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center
                        ) {
                            Text(
                                text = user.fullName.take(2).uppercase(),
                                style = MaterialTheme.typography.titleLarge,
                                color = NeonGreen,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                    Spacer(Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(user.fullName, style = MaterialTheme.typography.headlineSmall, color = CrispWhite)
                        Text("${user.memberId} • ${user.email}", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                        Spacer(Modifier.height(4.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            StatusPill(
                                label = user.verificationStatus,
                                tone = if (user.verificationStatus == AccountVerificationStatus.VERIFIED.name) PillTone.EMERALD else PillTone.AMBER
                            )
                            StatusPill(label = user.phoneNumber, tone = PillTone.NEUTRAL)
                        }
                    }
                }
            }
        }

        item {
            MachinaxCard(onClick = { editingMpesa = !editingMpesa }) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.PhoneAndroid, contentDescription = null, tint = NeonGreen)
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text("Registered M-Pesa Payment Method", style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                            Text(user.mpesaNumber, style = MaterialTheme.typography.bodySmall, color = SoftSage)
                        }
                    }
                    Text(if (editingMpesa) "Close" else "Edit", style = MaterialTheme.typography.labelLarge, color = NeonGreen)
                }
                if (editingMpesa) {
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = mpesaInput,
                        onValueChange = { mpesaInput = it },
                        label = { Text("Kenyan M-Pesa Phone (+254 / 07XX)") },
                        singleLine = true,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = NeonGreen,
                            unfocusedBorderColor = ForestBorder,
                            focusedTextColor = CrispWhite,
                            unfocusedTextColor = CrispWhite
                        ),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(8.dp))
                    NeonPrimaryButton(
                        text = "Save M-Pesa Number",
                        onClick = {
                            onUpdateMpesaNumber(mpesaInput)
                            editingMpesa = false
                        },
                        modifier = Modifier.fillMaxWidth(),
                        testTag = "profile_save_mpesa"
                    )
                }
            }
        }

        item {
            ProfileMenuRow(
                icon = Icons.Default.VerifiedUser,
                title = "Account Verification & KYC",
                subtitle = "Status: ${user.verificationStatus}",
                onClick = onOpenVerification,
                testTag = "profile_verification_row"
            )
        }
        item {
            ProfileMenuRow(
                icon = Icons.Default.Lock,
                title = "Security & Password",
                subtitle = "PBKDF2 hashing, SHA-256 ledger integrity",
                onClick = onOpenSecurity,
                testTag = "profile_security_row"
            )
        }
        item {
            ProfileMenuRow(
                icon = Icons.Default.History,
                title = "Transaction History",
                subtitle = "Full immutable audit-hashed wallet ledger",
                onClick = onOpenTransactions,
                testTag = "profile_transactions_row"
            )
        }
        item {
            ProfileMenuRow(
                icon = Icons.Default.Share,
                title = "Referrals & Marketing Budget",
                subtitle = "Code: ${user.referralCode}",
                onClick = onOpenReferrals,
                testTag = "profile_referrals_row"
            )
        }
        item {
            ProfileMenuRow(
                icon = Icons.Default.Notifications,
                title = "Notifications",
                subtitle = if (unreadNotificationsCount > 0) "$unreadNotificationsCount unread alerts" else "All caught up",
                onClick = onOpenNotifications,
                testTag = "profile_notifications_row"
            )
        }
        item {
            ProfileMenuRow(
                icon = Icons.AutoMirrored.Filled.HelpOutline,
                title = "Customer Support",
                subtitle = "Submit a ticket or view responses",
                onClick = onOpenSupport,
                testTag = "profile_support_row"
            )
        }
        item {
            ProfileMenuRow(
                icon = Icons.Default.Description,
                title = "Terms, Risk Disclosure & Privacy Policy",
                subtitle = "Kenyan revenue-sharing & compliance framework",
                onClick = onOpenLegal,
                testTag = "profile_legal_row"
            )
        }
        item {
            ProfileMenuRow(
                icon = Icons.Default.AdminPanelSettings,
                title = "Admin Governance Portal",
                subtitle = "Separate role-based admin login",
                onClick = onOpenAdminPortal,
                testTag = "profile_admin_row"
            )
        }

        item {
            Spacer(Modifier.height(4.dp))
            ForestOutlineButton(
                text = "Log Out of Member Session",
                onClick = onLogout,
                modifier = Modifier.fillMaxWidth(),
                testTag = "profile_logout_button"
            )
            Spacer(Modifier.height(16.dp))
        }
    }
}

@Composable
private fun ProfileMenuRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
    testTag: String
) {
    MachinaxCard(
        onClick = onClick,
        contentPadding = PaddingValues(14.dp),
        modifier = Modifier.testTag(testTag)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(icon, contentDescription = null, tint = NeonGreen, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = SoftSage)
            }
            Icon(Icons.Default.ChevronRight, contentDescription = null, tint = SoftSage)
        }
    }
}

@Composable
fun ReferralsScreen(
    user: UserEntity,
    config: PlatformConfigEntity?,
    referrals: List<ReferralRecordEntity>,
    onBack: () -> Unit,
    onCopied: (String) -> Unit
) {
    val clipboard = LocalClipboardManager.current
    val context = LocalContext.current
    val referralLink = "https://machinax.co.ke/join/${user.referralCode}"
    val remainingBudget = ((config?.marketingBudgetKes ?: 500_000.0) - (config?.marketingBudgetSpentKes ?: 0.0)).coerceAtLeast(0.0)

    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(
                title = "Referrals",
                subtitle = "Funded by Approved Marketing Budget",
                onBack = onBack
            )
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item { DemoModeBanner(isDemoMode = config?.isDemoMode ?: true) }

            item {
                HeroGradientCard {
                    Text("YOUR REFERRAL CODE", style = MaterialTheme.typography.labelMedium, color = SoftSage)
                    Spacer(Modifier.height(4.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(user.referralCode, style = MaterialTheme.typography.displaySmall, color = NeonGreen)
                        IconButton(onClick = {
                            clipboard.setText(AnnotatedString(user.referralCode))
                            onCopied("Copied code ${user.referralCode}")
                        }) {
                            Icon(Icons.Default.ContentCopy, contentDescription = "Copy referral code", tint = CrispWhite)
                        }
                    }
                    Text(referralLink, style = MaterialTheme.typography.bodySmall, color = SoftSage)
                    Spacer(Modifier.height(12.dp))
                    NeonPrimaryButton(
                        text = "Share Referral Link",
                        onClick = {
                            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                                putExtra(Intent.EXTRA_TEXT, "Join Machinax Kenya with my referral code ${user.referralCode}: $referralLink")
                                type = "text/plain"
                            }
                            context.startActivity(Intent.createChooser(sendIntent, "Share Machinax Referral"))
                        },
                        modifier = Modifier.fillMaxWidth(),
                        testTag = "referrals_share_button"
                    )
                }
            }

            item {
                MachinaxCard {
                    Text("Marketing Budget Compliance Rule", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                    Spacer(Modifier.height(6.dp))
                    Text(
                        "Referral bonuses (${SecurityUtils.formatKesCompact(config?.referralBonusKes ?: 150.0)} per eligible invite) are disbursed strictly from the Admin-Approved Marketing Budget — NEVER from new members' deposits.",
                        style = MaterialTheme.typography.bodySmall,
                        color = EmeraldAccent
                    )
                    Spacer(Modifier.height(8.dp))
                    DetailKeyValueRow("Remaining Marketing Budget", SecurityUtils.formatKesCompact(remainingBudget), NeonGreen)
                    DetailKeyValueRow("Your Earned Referral Bonuses", SecurityUtils.formatKesCompact(user.referralBonusEarnedKes))
                }
            }

            item { SectionHeader(title = "Referred Members (${referrals.size})") }
            if (referrals.isEmpty()) {
                item {
                    MachinaxCard {
                        Text("No referred members yet. Share your code above.", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                    }
                }
            } else {
                items(referrals, key = { it.id }) { ref ->
                    MachinaxCard(contentPadding = PaddingValues(14.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(ref.referredMemberName, style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                                Text("${ref.referredMemberId} • ${ref.budgetSource}", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                            }
                            Text("+${SecurityUtils.formatKesCompact(ref.bonusAmountKes)}", style = MaterialTheme.typography.titleSmall, color = NeonGreen)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun NotificationsScreen(
    notifications: List<NotificationEntity>,
    onBack: () -> Unit,
    onMarkAllRead: () -> Unit
) {
    LaunchedEffect(Unit) {
        onMarkAllRead()
    }

    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(
                title = "Notifications",
                subtitle = "${notifications.size} alerts",
                onBack = onBack
            )
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (notifications.isEmpty()) {
                item {
                    MachinaxCard {
                        Text("No notifications yet.", style = MaterialTheme.typography.bodyMedium, color = SoftSage)
                    }
                }
            } else {
                items(notifications, key = { it.id }) { item ->
                    MachinaxCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(item.title, style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                            StatusPill(label = item.category, tone = PillTone.NEON)
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(item.message, style = MaterialTheme.typography.bodySmall, color = SoftSage)
                        Spacer(Modifier.height(4.dp))
                        Text(SecurityUtils.formatDateTime(item.createdAt), style = MaterialTheme.typography.labelSmall, color = SoftSage.copy(alpha = 0.7f))
                    }
                }
            }
        }
    }
}

@Composable
fun SupportScreen(
    tickets: List<SupportTicketEntity>,
    isBusy: Boolean,
    onBack: () -> Unit,
    onSubmitTicket: (String, String, String) -> Unit
) {
    var subject by rememberSaveable { mutableStateOf("") }
    var category by rememberSaveable { mutableStateOf("Wallet & M-Pesa") }
    var message by rememberSaveable { mutableStateOf("") }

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
            MachinaxTopBar(title = "Customer Support", subtitle = "Machinax Kenya Desk", onBack = onBack)
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                MachinaxCard(highlighted = true) {
                    Text("Open a Support Ticket", style = MaterialTheme.typography.titleLarge, color = CrispWhite)
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = subject,
                        onValueChange = { subject = it },
                        label = { Text("Subject") },
                        singleLine = true,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth().testTag("support_subject_input")
                    )
                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(
                        value = category,
                        onValueChange = { category = it },
                        label = { Text("Category (e.g. Wallet, Machines, KYC)") },
                        singleLine = true,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(
                        value = message,
                        onValueChange = { message = it },
                        label = { Text("Describe your inquiry") },
                        minLines = 3,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth().testTag("support_message_input")
                    )
                    Spacer(Modifier.height(12.dp))
                    NeonPrimaryButton(
                        text = if (isBusy) "Sending..." else "Submit Support Ticket",
                        onClick = {
                            onSubmitTicket(subject, category, message)
                            subject = ""
                            message = ""
                        },
                        enabled = !isBusy,
                        modifier = Modifier.fillMaxWidth(),
                        testTag = "support_submit_button"
                    )
                }
            }

            item { SectionHeader(title = "Your Tickets (${tickets.size})") }
            items(tickets, key = { it.id }) { ticket ->
                MachinaxCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(ticket.subject, style = MaterialTheme.typography.titleSmall, color = CrispWhite, modifier = Modifier.weight(1f))
                        StatusPill(
                            label = ticket.status,
                            tone = if (ticket.status == "RESOLVED") PillTone.EMERALD else PillTone.AMBER
                        )
                    }
                    Spacer(Modifier.height(4.dp))
                    Text(ticket.message, style = MaterialTheme.typography.bodySmall, color = SoftSage)
                    if (ticket.adminReply.isNotBlank()) {
                        Spacer(Modifier.height(8.dp))
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = DeepForestBlack
                        ) {
                            Text(
                                text = "Support Reply: ${ticket.adminReply}",
                                style = MaterialTheme.typography.bodySmall,
                                color = NeonGreen,
                                modifier = Modifier.padding(10.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun AccountVerificationScreen(
    user: UserEntity,
    isBusy: Boolean,
    onBack: () -> Unit,
    onSubmitVerification: (String, Boolean) -> Unit
) {
    var docRef by rememberSaveable { mutableStateOf(user.kycDocumentRef) }
    var otpCode by rememberSaveable { mutableStateOf("") }
    var generatedDemoOtp by rememberSaveable { mutableStateOf("") }

    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(title = "Account Verification", subtitle = user.memberId, onBack = onBack)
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
                DetailKeyValueRow("Member ID", user.memberId)
                DetailKeyValueRow("Kenyan Phone", user.phoneNumber)
                DetailKeyValueRow("Verification Status", user.verificationStatus, NeonGreen)
            }

            if (user.verificationStatus != AccountVerificationStatus.VERIFIED.name) {
                MachinaxCard {
                    Text("Demo KYC & Kenyan Phone OTP", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                    Spacer(Modifier.height(8.dp))
                    ForestOutlineButton(
                        text = "Send Demo SMS OTP to ${SecurityUtils.maskPhone(user.phoneNumber)}",
                        onClick = { generatedDemoOtp = "482910" },
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (generatedDemoOtp.isNotEmpty()) {
                        Spacer(Modifier.height(8.dp))
                        Text("Demo OTP Code: $generatedDemoOtp", style = MaterialTheme.typography.labelLarge, color = NeonGreen)
                    }
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = otpCode,
                        onValueChange = { otpCode = it },
                        label = { Text("Enter Demo OTP Code") },
                        singleLine = true,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = NeonGreen,
                            unfocusedBorderColor = ForestBorder,
                            focusedTextColor = CrispWhite,
                            unfocusedTextColor = CrispWhite
                        ),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = docRef,
                        onValueChange = { docRef = it },
                        label = { Text("Kenyan National ID / Passport Ref (Last 6 chars)") },
                        singleLine = true,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = NeonGreen,
                            unfocusedBorderColor = ForestBorder,
                            focusedTextColor = CrispWhite,
                            unfocusedTextColor = CrispWhite
                        ),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(12.dp))
                    NeonPrimaryButton(
                        text = if (isBusy) "Verifying..." else "Complete Demo Verification",
                        onClick = { onSubmitVerification(docRef, generatedDemoOtp.isNotEmpty() && otpCode == generatedDemoOtp) },
                        enabled = !isBusy,
                        modifier = Modifier.fillMaxWidth(),
                        testTag = "verification_submit_button"
                    )
                }
            }
        }
    }
}

@Composable
fun SecuritySettingsScreen(
    user: UserEntity,
    isBusy: Boolean,
    onBack: () -> Unit,
    onChangePassword: (String, String) -> Unit
) {
    var currentPwd by rememberSaveable { mutableStateOf("") }
    var newPwd by rememberSaveable { mutableStateOf("") }

    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(title = "Security & Controls", subtitle = "Cryptographic & Ledger Safeguards", onBack = onBack)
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
            MachinaxCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Shield, contentDescription = null, tint = NeonGreen)
                    Spacer(Modifier.width(10.dp))
                    Text("Platform Security Architecture", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                }
                Spacer(Modifier.height(8.dp))
                Text("• Passwords hashed with PBKDF2WithHmacSHA256 + per-account random salt.", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                Text("• Wallet ledger rows include SHA-256 immutable verification checksums.", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                Text("• Withdrawals enforce idempotency keys & anti-double-payment locking.", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                Text("• M-Pesa Daraja secrets are server-side only and never embedded in the APK.", style = MaterialTheme.typography.bodySmall, color = SoftSage)
            }

            MachinaxCard {
                Text("Change Password (${user.memberId})", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                Spacer(Modifier.height(10.dp))
                OutlinedTextField(
                    value = currentPwd,
                    onValueChange = { currentPwd = it },
                    label = { Text("Current Password") },
                    visualTransformation = PasswordVisualTransformation(),
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = NeonGreen,
                        unfocusedBorderColor = ForestBorder,
                        focusedTextColor = CrispWhite,
                        unfocusedTextColor = CrispWhite
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.height(10.dp))
                OutlinedTextField(
                    value = newPwd,
                    onValueChange = { newPwd = it },
                    label = { Text("New Password (min 8 chars)") },
                    visualTransformation = PasswordVisualTransformation(),
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = NeonGreen,
                        unfocusedBorderColor = ForestBorder,
                        focusedTextColor = CrispWhite,
                        unfocusedTextColor = CrispWhite
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.height(12.dp))
                NeonPrimaryButton(
                    text = if (isBusy) "Updating..." else "Update Password",
                    onClick = {
                        onChangePassword(currentPwd, newPwd)
                        currentPwd = ""
                        newPwd = ""
                    },
                    enabled = !isBusy,
                    modifier = Modifier.fillMaxWidth(),
                    testTag = "security_change_password_button"
                )
            }
        }
    }
}

@Composable
fun TransactionHistoryScreen(
    transactions: List<WalletTransactionEntity>,
    onBack: () -> Unit
) {
    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(title = "Transaction History", subtitle = "${transactions.size} immutable ledger entries", onBack = onBack)
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item { DemoModeBanner(isDemoMode = true) }
            items(transactions, key = { it.id }) { tx ->
                TransactionRowCard(tx)
            }
        }
    }
}

@Composable
fun LegalScreen(onBack: () -> Unit) {
    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(title = "Terms & Privacy Policy", subtitle = "Compliance & Risk Disclosures", onBack = onBack)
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
            MachinaxCard(highlighted = true) {
                Text("1. Demo Mode & Simulated Balances Notice", style = MaterialTheme.typography.titleMedium, color = WarningAmber)
                Spacer(Modifier.height(6.dp))
                Text(
                    "Machinax currently operates in Demo Mode. All KSh balances, M-Pesa STK Push interactions, machine allocations, and revenue distributions displayed in Demo Mode are simulated and do not represent real money or live deposit acceptance.",
                    style = MaterialTheme.typography.bodySmall,
                    color = CrispWhite
                )
            }
            MachinaxCard {
                Text("2. Non-Guaranteed Revenue-Sharing Terms", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                Spacer(Modifier.height(6.dp))
                Text(
                    "Projected daily distributions and estimated total payouts are illustrative figures calculated from target utilization. Machinax does not promise fixed or guaranteed investment returns. Actual distributions are funded solely by verified operating business revenue minus documented operating expenses, governed by signed Kenyan commercial revenue-share contracts.",
                    style = MaterialTheme.typography.bodySmall,
                    color = SoftSage
                )
            }
            MachinaxCard {
                Text("3. Referral Marketing Budget Policy", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                Spacer(Modifier.height(6.dp))
                Text(
                    "Referral incentives are paid exclusively from an Admin-approved Marketing Budget allocation and are never funded by new members' machine purchases or deposits.",
                    style = MaterialTheme.typography.bodySmall,
                    color = SoftSage
                )
            }
            MachinaxCard {
                Text("4. Kenya Data Protection & Privacy Policy", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                Spacer(Modifier.height(6.dp))
                Text(
                    "Personal identification details, Kenyan phone numbers (+254), and M-Pesa verification records are processed solely for account authentication, KYC verification, fraud prevention, and payout reconciliation in alignment with the Kenya Data Protection Act, 2019.",
                    style = MaterialTheme.typography.bodySmall,
                    color = SoftSage
                )
            }
        }
    }
}

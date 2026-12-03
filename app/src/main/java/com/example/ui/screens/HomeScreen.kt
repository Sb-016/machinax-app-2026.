package com.example.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.PrecisionManufacturing
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.model.AccountVerificationStatus
import com.example.data.model.AnnouncementEntity
import com.example.data.model.PlatformConfigEntity
import com.example.data.model.TransactionType
import com.example.data.model.UserEntity
import com.example.data.model.UserMachineEntity
import com.example.data.model.WalletTransactionEntity
import com.example.data.security.SecurityUtils
import com.example.ui.components.DemoModeBanner
import com.example.ui.components.HeroGradientCard
import com.example.ui.components.MachinaxCard
import com.example.ui.components.NeonPrimaryButton
import com.example.ui.components.PillTone
import com.example.ui.components.SectionHeader
import com.example.ui.components.StatusPill
import com.example.ui.theme.CrispWhite
import com.example.ui.theme.DeepForestBlack
import com.example.ui.theme.EmeraldAccent
import com.example.ui.theme.ForestBorder
import com.example.ui.theme.ForestSurfaceElevated
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.SoftSage
import com.example.ui.theme.WarningAmber

@Composable
fun HomeScreen(
    user: UserEntity,
    config: PlatformConfigEntity?,
    userMachines: List<UserMachineEntity>,
    transactions: List<WalletTransactionEntity>,
    announcements: List<AnnouncementEntity>,
    unreadNotificationsCount: Int,
    onOpenMarketplace: () -> Unit,
    onOpenCalculator: () -> Unit,
    onOpenWallet: () -> Unit,
    onOpenMyMachines: () -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenVerification: () -> Unit,
    onOpenTransactions: () -> Unit
) {
    val activeMachines = userMachines.filter { !it.isCompleted }
    val dayAgo = System.currentTimeMillis() - 86_400_000L
    val todaysDistributions = transactions
        .filter { it.type == TransactionType.REVENUE_DISTRIBUTION.name && it.createdAt >= dayAgo }
        .sumOf { it.amountKes }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBlack),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Jambo, ${user.fullName.substringBefore(" ")}",
                        style = MaterialTheme.typography.headlineMedium,
                        color = CrispWhite
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            text = user.memberId,
                            style = MaterialTheme.typography.labelMedium,
                            color = NeonGreen
                        )
                        Spacer(Modifier.width(8.dp))
                        StatusPill(
                            label = if (user.verificationStatus == AccountVerificationStatus.VERIFIED.name) "VERIFIED" else "VERIFY ID",
                            tone = if (user.verificationStatus == AccountVerificationStatus.VERIFIED.name) PillTone.EMERALD else PillTone.AMBER
                        )
                    }
                }
                IconButton(
                    onClick = onOpenNotifications,
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(ForestSurfaceElevated)
                        .testTag("home_notifications_button")
                ) {
                    BadgedBox(
                        badge = {
                            if (unreadNotificationsCount > 0) {
                                Badge(containerColor = NeonGreen, contentColor = ObsidianBlack) {
                                    Text("$unreadNotificationsCount")
                                }
                            }
                        }
                    ) {
                        Icon(
                            imageVector = Icons.Default.Notifications,
                            contentDescription = "Notifications",
                            tint = CrispWhite
                        )
                    }
                }
            }
        }

        item {
            DemoModeBanner(isDemoMode = config?.isDemoMode ?: true)
        }

        // Main Simulated Wallet & Fleet Command Card
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
            ) {
                Image(
                    painter = painterResource(id = R.drawable.img_hero_machinax_1796225308823),
                    contentDescription = "Machinax operations hub",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .matchParentSize()
                        .alpha(0.24f)
                )
                HeroGradientCard(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "SIMULATED WALLET BALANCE",
                            style = MaterialTheme.typography.labelMedium,
                            color = SoftSage
                        )
                        StatusPill(label = "DEMO LEDGER", tone = PillTone.AMBER)
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = SecurityUtils.formatKes(user.availableBalanceKes),
                        style = MaterialTheme.typography.displayLarge,
                        color = CrispWhite
                    )
                    if (user.pendingBalanceKes > 0) {
                        Text(
                            text = "Pending Payout Hold: ${SecurityUtils.formatKes(user.pendingBalanceKes)}",
                            style = MaterialTheme.typography.bodySmall,
                            color = WarningAmber
                        )
                    }
                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        NeonPrimaryButton(
                            text = "Explore Machines",
                            onClick = onOpenMarketplace,
                            modifier = Modifier.weight(1f),
                            testTag = "home_marketplace_shortcut"
                        )
                        Surface(
                            onClick = onOpenWallet,
                            shape = RoundedCornerShape(14.dp),
                            color = ObsidianBlack.copy(alpha = 0.7f),
                            modifier = Modifier
                                .height(50.dp)
                                .border(1.dp, NeonGreen.copy(alpha = 0.5f), RoundedCornerShape(14.dp))
                                .testTag("home_wallet_shortcut")
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 16.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = Icons.Default.AccountBalanceWallet,
                                    contentDescription = null,
                                    tint = NeonGreen,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(Modifier.width(6.dp))
                                Text("Wallet", style = MaterialTheme.typography.labelLarge, color = CrispWhite)
                            }
                        }
                    }
                }
            }
        }

        // KPI Grid: Total Verified Distributions, Active Machines, Today's Distributions
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                DashboardStatTile(
                    title = "Verified Distributions",
                    value = SecurityUtils.formatKesCompact(user.totalDistributionsKes),
                    icon = Icons.Default.TrendingUp,
                    accent = NeonGreen,
                    modifier = Modifier.weight(1f),
                    onClick = onOpenTransactions
                )
                DashboardStatTile(
                    title = "Active Machines",
                    value = "${activeMachines.size}",
                    icon = Icons.Default.PrecisionManufacturing,
                    accent = EmeraldAccent,
                    modifier = Modifier.weight(1f),
                    onClick = onOpenMyMachines
                )
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                DashboardStatTile(
                    title = "Today's Distributions",
                    value = SecurityUtils.formatKesCompact(todaysDistributions),
                    icon = Icons.Default.VerifiedUser,
                    accent = NeonGreen,
                    modifier = Modifier.weight(1f),
                    onClick = onOpenMyMachines
                )
                DashboardStatTile(
                    title = "Earnings Calculator",
                    value = "Simulate",
                    icon = Icons.Default.Calculate,
                    accent = WarningAmber,
                    modifier = Modifier.weight(1f),
                    onClick = onOpenCalculator
                )
            }
        }

        // Verification Callout if Unverified
        if (user.verificationStatus != AccountVerificationStatus.VERIFIED.name) {
            item {
                MachinaxCard(highlighted = true, onClick = onOpenVerification) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.VerifiedUser, contentDescription = null, tint = WarningAmber)
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Complete Account Verification", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                            Text(
                                "Verify your Kenyan phone and ID reference to unlock simulated withdrawal testing.",
                                style = MaterialTheme.typography.bodySmall,
                                color = SoftSage
                            )
                        }
                    }
                }
            }
        }

        // Announcements
        if (announcements.isNotEmpty()) {
            item {
                val ann = announcements.first()
                MachinaxCard {
                    Row(verticalAlignment = Alignment.Top) {
                        Icon(
                            imageVector = Icons.Default.Campaign,
                            contentDescription = null,
                            tint = NeonGreen,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text(ann.title, style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                            Spacer(Modifier.height(2.dp))
                            Text(ann.body, style = MaterialTheme.typography.bodySmall, color = SoftSage)
                        }
                    }
                }
            }
        }

        // Marketplace Quick Banner
        item {
            MachinaxCard(onClick = onOpenMarketplace) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Box(
                            modifier = Modifier
                                .size(44.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(DeepForestBlack)
                                .border(1.dp, NeonGreen.copy(alpha = 0.4f), RoundedCornerShape(12.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Default.Storefront, contentDescription = null, tint = NeonGreen)
                        }
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text("12 Machine Packages Available", style = MaterialTheme.typography.titleMedium, color = CrispWhite)
                            Text("KSh 200 Starter to KSh 100,000 Enterprise • 12–30 days", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                        }
                    }
                }
            }
        }

        // Recent Transactions
        item {
            SectionHeader(
                title = "Recent Ledger Activity",
                actionText = "View All",
                onActionClick = onOpenTransactions
            )
        }

        if (transactions.isEmpty()) {
            item {
                MachinaxCard {
                    Text(
                        text = "No transactions yet. Explore Machine Packages or test an M-Pesa Demo Deposit in Wallet.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = SoftSage
                    )
                }
            }
        } else {
            items(transactions.take(5), key = { it.id }) { tx ->
                TransactionRowCard(tx)
            }
        }

        item { Spacer(Modifier.height(12.dp)) }
    }
}

@Composable
private fun DashboardStatTile(
    title: String,
    value: String,
    icon: ImageVector,
    accent: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    MachinaxCard(
        modifier = modifier,
        onClick = onClick,
        contentPadding = PaddingValues(14.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = accent,
                modifier = Modifier.size(20.dp)
            )
            Text(
                text = "DEMO",
                style = MaterialTheme.typography.labelSmall,
                color = SoftSage
            )
        }
        Spacer(Modifier.height(10.dp))
        Text(
            text = value,
            style = MaterialTheme.typography.titleLarge,
            color = CrispWhite,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        Spacer(Modifier.height(2.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.bodySmall,
            color = SoftSage,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
fun TransactionRowCard(tx: WalletTransactionEntity) {
    val isCredit = tx.type == TransactionType.DEPOSIT.name ||
        tx.type == TransactionType.REVENUE_DISTRIBUTION.name ||
        tx.type == TransactionType.REFERRAL_MARKETING_BONUS.name ||
        tx.type == TransactionType.WITHDRAWAL_REFUND.name

    val typeLabel = TransactionType.entries.firstOrNull { it.name == tx.type }?.label ?: tx.type

    MachinaxCard(contentPadding = PaddingValues(14.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = typeLabel,
                    style = MaterialTheme.typography.titleSmall,
                    color = CrispWhite
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = tx.description,
                    style = MaterialTheme.typography.bodySmall,
                    color = SoftSage,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "${tx.referenceCode} • ${SecurityUtils.formatDateTime(tx.createdAt)}",
                    style = MaterialTheme.typography.labelSmall,
                    color = SoftSage.copy(alpha = 0.75f)
                )
            }
            Spacer(Modifier.width(10.dp))
            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = "${if (isCredit) "+" else "-"}${SecurityUtils.formatKesCompact(tx.amountKes)}",
                    style = MaterialTheme.typography.titleMedium,
                    color = if (isCredit) NeonGreen else CrispWhite,
                    fontWeight = FontWeight.Bold
                )
                Spacer(Modifier.height(4.dp))
                StatusPill(
                    label = tx.status,
                    tone = when (tx.status) {
                        "VERIFIED", "COMPLETED" -> PillTone.EMERALD
                        "PENDING" -> PillTone.AMBER
                        else -> PillTone.CORAL
                    }
                )
            }
        }
    }
}

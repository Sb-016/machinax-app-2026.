package com.example.ui.screens

import androidx.compose.animation.core.animateFloatAsState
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.model.UserMachineEntity
import com.example.data.security.SecurityUtils
import com.example.ui.components.DemoModeBanner
import com.example.ui.components.HeroGradientCard
import com.example.ui.components.MachineIllustration
import com.example.ui.components.MachinaxCard
import com.example.ui.components.NeonPrimaryButton
import com.example.ui.components.PillTone
import com.example.ui.components.StatusPill
import com.example.ui.theme.CrispWhite
import com.example.ui.theme.DeepForestBlack
import com.example.ui.theme.ForestBorder
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.SoftSage

@Composable
fun MyMachinesScreen(
    userMachines: List<UserMachineEntity>,
    onExploreMarketplace: () -> Unit
) {
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    val activeList = userMachines.filter { !it.isCompleted }
    val completedList = userMachines.filter { it.isCompleted }
    val displayed = if (selectedTab == 0) activeList else completedList

    val totalInvested = userMachines.sumOf { it.purchasePriceKes }
    val totalActual = userMachines.sumOf { it.actualDistributedKes }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBlack)
    ) {
        Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
            Text("My Machines", style = MaterialTheme.typography.headlineMedium, color = CrispWhite)
            Text("Active & completed hardware revenue-share contracts", style = MaterialTheme.typography.bodySmall, color = SoftSage)
            Spacer(Modifier.height(10.dp))
            DemoModeBanner(isDemoMode = true)
            Spacer(Modifier.height(12.dp))

            HeroGradientCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text("Total Deployed Capital", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                        Text(SecurityUtils.formatKesCompact(totalInvested), style = MaterialTheme.typography.titleLarge, color = CrispWhite)
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text("Actual Verified Distributions", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                        Text(SecurityUtils.formatKesCompact(totalActual), style = MaterialTheme.typography.titleLarge, color = NeonGreen)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))
            TabRow(
                selectedTabIndex = selectedTab,
                containerColor = DeepForestBlack,
                contentColor = NeonGreen,
                modifier = Modifier.clip(RoundedCornerShape(12.dp))
            ) {
                Tab(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    text = { Text("Active (${activeList.size})") },
                    modifier = Modifier.testTag("my_machines_tab_active")
                )
                Tab(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    text = { Text("Completed (${completedList.size})") },
                    modifier = Modifier.testTag("my_machines_tab_completed")
                )
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (displayed.isEmpty()) {
                item {
                    MachinaxCard {
                        Text(
                            text = if (selectedTab == 0) "No active machine contracts yet." else "No completed contracts yet.",
                            style = MaterialTheme.typography.titleMedium,
                            color = CrispWhite
                        )
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = "Explore the Machinax Marketplace starting from KSh 200 (Demo Mode) to activate a machine package.",
                            style = MaterialTheme.typography.bodySmall,
                            color = SoftSage
                        )
                        Spacer(Modifier.height(12.dp))
                        NeonPrimaryButton(
                            text = "Browse Marketplace",
                            onClick = onExploreMarketplace,
                            modifier = Modifier.fillMaxWidth(),
                            testTag = "my_machines_empty_browse"
                        )
                    }
                }
            } else {
                items(displayed, key = { it.id }) { contract ->
                    UserMachineContractCard(contract)
                }
            }
            item { Spacer(Modifier.height(12.dp)) }
        }
    }
}

@Composable
private fun UserMachineContractCard(contract: UserMachineEntity) {
    val animatedProgress by animateFloatAsState(
        targetValue = contract.progressFraction,
        label = "contract_progress"
    )
    MachinaxCard(highlighted = !contract.isCompleted) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            MachineIllustration(
                visualTypeName = contract.visualType,
                tierImageKey = when (contract.category) {
                    "STARTER", "STANDARD" -> "starter"
                    "ADVANCED", "PREMIUM" -> "industrial"
                    else -> "enterprise"
                },
                codeBadge = contract.contractReference,
                modifier = Modifier
                    .width(96.dp)
                    .height(92.dp)
            )
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = contract.machineName,
                        style = MaterialTheme.typography.titleMedium,
                        color = CrispWhite,
                        modifier = Modifier.weight(1f)
                    )
                    StatusPill(
                        label = if (contract.isCompleted) "COMPLETED" else "${contract.remainingDays}d LEFT",
                        tone = if (contract.isCompleted) PillTone.EMERALD else PillTone.NEON
                    )
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "Purchased ${SecurityUtils.formatDateOnly(contract.purchasedAt)} • ${contract.durationDays}-day cycle",
                    style = MaterialTheme.typography.bodySmall,
                    color = SoftSage
                )
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text("Daily Proj.", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                        Text(
                            SecurityUtils.formatKesCompact(contract.projectedDailyDistributionKes),
                            style = MaterialTheme.typography.titleSmall,
                            color = CrispWhite
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text("Actual Distributed", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                        Text(
                            SecurityUtils.formatKesCompact(contract.actualDistributedKes),
                            style = MaterialTheme.typography.titleSmall,
                            color = NeonGreen,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        LinearProgressIndicator(
            progress = { animatedProgress },
            modifier = Modifier
                .fillMaxWidth()
                .height(8.dp)
                .clip(RoundedCornerShape(50)),
            color = NeonGreen,
            trackColor = ForestBorder
        )
        Spacer(Modifier.height(6.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text("Day ${contract.daysPaid} of ${contract.durationDays}", style = MaterialTheme.typography.labelSmall, color = SoftSage)
            Text("Est. Target: ${SecurityUtils.formatKesCompact(contract.estimatedTotalPayoutKes)}", style = MaterialTheme.typography.labelSmall, color = SoftSage)
        }
    }
}

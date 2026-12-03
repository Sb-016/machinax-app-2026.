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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.model.EarningsBreakdown
import com.example.data.model.MachineCategory
import com.example.data.model.MachinePackageEntity
import com.example.data.model.UserEntity
import com.example.data.security.SecurityUtils
import com.example.ui.components.DemoModeBanner
import com.example.ui.components.ForestOutlineButton
import com.example.ui.components.HeroGradientCard
import com.example.ui.components.MachineIllustration
import com.example.ui.components.MachinaxCard
import com.example.ui.components.MachinaxTopBar
import com.example.ui.components.NeonPrimaryButton
import com.example.ui.components.PillTone
import com.example.ui.components.StatusPill
import com.example.ui.components.tierDrawableForKey
import com.example.ui.theme.CrispWhite
import com.example.ui.theme.DeepForestBlack
import com.example.ui.theme.EmeraldAccent
import com.example.ui.theme.ErrorCoral
import com.example.ui.theme.ForestBorder
import com.example.ui.theme.ForestSurface
import com.example.ui.theme.ForestSurfaceElevated
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.SoftSage
import com.example.ui.theme.WarningAmber

@Composable
fun MarketplaceScreen(
    machines: List<MachinePackageEntity>,
    onSelectMachine: (String) -> Unit,
    onOpenCalculator: (String?) -> Unit
) {
    var selectedCategory by rememberSaveable { mutableStateOf("ALL") }
    var searchQuery by rememberSaveable { mutableStateOf("") }

    val filtered = remember(machines, selectedCategory, searchQuery) {
        machines.filter { m ->
            val matchesCat = selectedCategory == "ALL" || m.category == selectedCategory
            val q = searchQuery.trim().lowercase()
            val matchesSearch = q.isEmpty() ||
                m.name.lowercase().contains(q) ||
                m.code.lowercase().contains(q) ||
                m.description.lowercase().contains(q)
            matchesCat && matchesSearch
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBlack)
    ) {
        Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text("Machine Marketplace", style = MaterialTheme.typography.headlineMedium, color = CrispWhite)
                    Text("${machines.size} revenue-sharing hardware packages", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                }
                IconButton(
                    onClick = { onOpenCalculator(null) },
                    modifier = Modifier
                        .clip(RoundedCornerShape(12.dp))
                        .background(ForestSurfaceElevated)
                        .testTag("marketplace_calculator_button")
                ) {
                    Icon(Icons.Default.Calculate, contentDescription = "Earnings Calculator", tint = NeonGreen)
                }
            }
            Spacer(Modifier.height(10.dp))
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text("Search solar, EV, cold-chain, edge vault...") },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = NeonGreen) },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = NeonGreen,
                    unfocusedBorderColor = ForestBorder,
                    focusedContainerColor = DeepForestBlack,
                    unfocusedContainerColor = DeepForestBlack,
                    focusedTextColor = CrispWhite,
                    unfocusedTextColor = CrispWhite
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("marketplace_search_input")
            )
            Spacer(Modifier.height(10.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    CategoryChip(
                        label = "All (${machines.size})",
                        selected = selectedCategory == "ALL",
                        onClick = { selectedCategory = "ALL" }
                    )
                }
                items(MachineCategory.entries) { category ->
                    CategoryChip(
                        label = category.label,
                        selected = selectedCategory == category.name,
                        onClick = { selectedCategory = category.name }
                    )
                }
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(filtered, key = { it.id }) { machine ->
                MachinePackageCard(
                    machine = machine,
                    onClick = { onSelectMachine(machine.id) }
                )
            }
            item { Spacer(Modifier.height(12.dp)) }
        }
    }
}

@Composable
private fun CategoryChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit
) {
    FilterChip(
        selected = selected,
        onClick = onClick,
        label = { Text(label) },
        colors = FilterChipDefaults.filterChipColors(
            selectedContainerColor = NeonGreen,
            selectedLabelColor = ObsidianBlack,
            containerColor = ForestSurface,
            labelColor = SoftSage
        ),
        border = FilterChipDefaults.filterChipBorder(
            enabled = true,
            selected = selected,
            borderColor = ForestBorder,
            selectedBorderColor = NeonGreen
        )
    )
}

@Composable
private fun MachinePackageCard(
    machine: MachinePackageEntity,
    onClick: () -> Unit
) {
    val categoryLabel = MachineCategory.entries.firstOrNull { it.name == machine.category }?.label ?: machine.category
    val isAvailable = machine.isActive && machine.availableUnits > 0

    MachinaxCard(
        onClick = onClick,
        modifier = Modifier
            .fillMaxWidth()
            .testTag("machine_card_${machine.id}")
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            MachineIllustration(
                visualTypeName = machine.visualType,
                tierImageKey = machine.tierImageKey,
                codeBadge = machine.code,
                modifier = Modifier
                    .width(114.dp)
                    .height(104.dp)
            )
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    StatusPill(label = categoryLabel.uppercase(), tone = PillTone.NEON)
                    StatusPill(
                        label = if (isAvailable) "${machine.availableUnits} left" else "Unavailable",
                        tone = if (isAvailable) PillTone.EMERALD else PillTone.CORAL
                    )
                }
                Spacer(Modifier.height(6.dp))
                Text(
                    text = machine.name,
                    style = MaterialTheme.typography.titleMedium,
                    color = CrispWhite,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = machine.description,
                    style = MaterialTheme.typography.bodySmall,
                    color = SoftSage,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text("Price", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                        Text(
                            SecurityUtils.formatKesCompact(machine.purchasePriceKes),
                            style = MaterialTheme.typography.titleMedium,
                            color = CrispWhite,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("Est. Daily", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                        Text(
                            SecurityUtils.formatKesCompact(machine.projectedDailyDistributionKes),
                            style = MaterialTheme.typography.titleSmall,
                            color = NeonGreen
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text("Est. Total (${machine.durationDays}d)", style = MaterialTheme.typography.labelSmall, color = SoftSage)
                        Text(
                            SecurityUtils.formatKesCompact(machine.estimatedTotalPayoutKes),
                            style = MaterialTheme.typography.titleSmall,
                            color = CrispWhite
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun MachineDetailScreen(
    machine: MachinePackageEntity?,
    onBack: () -> Unit,
    onBuyClick: (String) -> Unit,
    onOpenCalculator: (String) -> Unit
) {
    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(
                title = machine?.name ?: "Machine Details",
                subtitle = machine?.code,
                onBack = onBack
            )
        }
    ) { padding ->
        if (machine == null) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding),
                contentAlignment = Alignment.Center
            ) {
                Text("Machine package not found.", color = SoftSage)
            }
            return@Scaffold
        }

        val breakdown = EarningsBreakdown.calculate(
            purchasePriceKes = machine.purchasePriceKes,
            estimatedTotalPayoutKes = machine.estimatedTotalPayoutKes,
            earningDays = machine.durationDays
        )
        val canPurchase = machine.isActive && machine.availableUnits > 0

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            DemoModeBanner(isDemoMode = true)

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(210.dp)
                    .clip(RoundedCornerShape(20.dp))
            ) {
                Image(
                    painter = painterResource(id = tierDrawableForKey(machine.tierImageKey)),
                    contentDescription = machine.name,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxSize()
                        .alpha(0.35f)
                )
                MachineIllustration(
                    visualTypeName = machine.visualType,
                    tierImageKey = machine.tierImageKey,
                    codeBadge = "${machine.code} • ${machine.category}",
                    modifier = Modifier.fillMaxSize()
                )
            }

            MachinaxCard(highlighted = true) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Purchase Price (Capital)", style = MaterialTheme.typography.labelMedium, color = SoftSage)
                        Text(
                            SecurityUtils.formatKes(machine.purchasePriceKes),
                            style = MaterialTheme.typography.displaySmall,
                            color = CrispWhite
                        )
                    }
                    StatusPill(
                        label = if (canPurchase) "${machine.availableUnits} Units Available" else "Paused / Sold Out",
                        tone = if (canPurchase) PillTone.EMERALD else PillTone.CORAL
                    )
                }
                Spacer(Modifier.height(12.dp))
                Text(machine.description, style = MaterialTheme.typography.bodyLarge, color = CrispWhite)
            }

            MachinaxCard {
                Text("Illustrative Financial Assumptions", style = MaterialTheme.typography.titleLarge, color = CrispWhite)
                Spacer(Modifier.height(10.dp))
                DetailKeyValueRow("Capital Allocation", SecurityUtils.formatKes(breakdown.capitalKes))
                DetailKeyValueRow("Projected Surplus (Illustrative)", SecurityUtils.formatKes(breakdown.projectedSurplusKes), NeonGreen)
                DetailKeyValueRow("Estimated Total Payout", SecurityUtils.formatKes(breakdown.estimatedTotalPayoutKes))
                DetailKeyValueRow("Contract Duration", "${breakdown.earningDays} days")
                DetailKeyValueRow("Projected Daily Distribution", "${SecurityUtils.formatKes(breakdown.illustrativeDailyDistributionKes)} / day", NeonGreen)
                Spacer(Modifier.height(10.dp))
                CapitalProfitBar(breakdown.capitalPortionRatio)
            }

            MachinaxCard {
                Text("Verified Revenue Backing & Contract Terms", style = MaterialTheme.typography.titleLarge, color = CrispWhite)
                Spacer(Modifier.height(8.dp))
                Text("Revenue Source: ${machine.revenueSourceSummary}", style = MaterialTheme.typography.bodyMedium, color = CrispWhite)
                Spacer(Modifier.height(6.dp))
                Text(machine.contractTerms, style = MaterialTheme.typography.bodySmall, color = SoftSage)
                Spacer(Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.Top) {
                    Icon(Icons.Default.Info, contentDescription = null, tint = WarningAmber, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(
                        "Returns are not guaranteed. Actual daily distributions depend strictly on verified operating revenue minus expenses.",
                        style = MaterialTheme.typography.bodySmall,
                        color = WarningAmber
                    )
                }
            }

            ForestOutlineButton(
                text = "Simulate in Earnings Calculator",
                onClick = { onOpenCalculator(machine.id) },
                modifier = Modifier.fillMaxWidth(),
                testTag = "detail_open_calculator"
            )

            NeonPrimaryButton(
                text = if (canPurchase) "BUY MACHINE (${SecurityUtils.formatKesCompact(machine.purchasePriceKes)})" else "Currently Unavailable",
                onClick = { onBuyClick(machine.id) },
                enabled = canPurchase,
                modifier = Modifier.fillMaxWidth(),
                testTag = "detail_buy_machine_button"
            )
            Spacer(Modifier.height(16.dp))
        }
    }
}

@Composable
fun PurchaseConfirmationScreen(
    machine: MachinePackageEntity?,
    user: UserEntity?,
    isBusy: Boolean,
    onBack: () -> Unit,
    onGoToDeposit: () -> Unit,
    onConfirmPurchase: (String) -> Unit
) {
    var acceptedDisclosure by rememberSaveable { mutableStateOf(false) }

    Scaffold(
        containerColor = ObsidianBlack,
        topBar = {
            MachinaxTopBar(
                title = "Confirm Machine Purchase",
                subtitle = "Demo Mode Contract Activation",
                onBack = onBack
            )
        }
    ) { padding ->
        if (machine == null || user == null) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                Text("Unable to load purchase context.", color = SoftSage)
            }
            return@Scaffold
        }

        val hasSufficientBalance = user.availableBalanceKes >= machine.purchasePriceKes
        val remainingAfter = user.availableBalanceKes - machine.purchasePriceKes

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            DemoModeBanner(isDemoMode = true)

            HeroGradientCard {
                Text("CONTRACT SUMMARY", style = MaterialTheme.typography.labelMedium, color = NeonGreen)
                Spacer(Modifier.height(6.dp))
                Text(machine.name, style = MaterialTheme.typography.headlineSmall, color = CrispWhite)
                Text("${machine.code} • ${machine.durationDays}-day revenue-share term", style = MaterialTheme.typography.bodySmall, color = SoftSage)
                Spacer(Modifier.height(12.dp))
                DetailKeyValueRow("Member ID", user.memberId)
                DetailKeyValueRow("Purchase Capital (Demo)", SecurityUtils.formatKes(machine.purchasePriceKes))
                DetailKeyValueRow("Current Wallet Balance", SecurityUtils.formatKes(user.availableBalanceKes))
                DetailKeyValueRow(
                    "Balance After Purchase",
                    if (hasSufficientBalance) SecurityUtils.formatKes(remainingAfter) else "Insufficient Funds",
                    if (hasSufficientBalance) NeonGreen else ErrorCoral
                )
            }

            if (!hasSufficientBalance) {
                MachinaxCard {
                    Text("Insufficient Simulated Wallet Balance", style = MaterialTheme.typography.titleMedium, color = ErrorCoral)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        "You need ${SecurityUtils.formatKes(machine.purchasePriceKes - user.availableBalanceKes)} more in your simulated wallet to activate this machine.",
                        style = MaterialTheme.typography.bodySmall,
                        color = SoftSage
                    )
                    Spacer(Modifier.height(10.dp))
                    ForestOutlineButton(
                        text = "Go to M-Pesa Demo Deposit",
                        onClick = onGoToDeposit,
                        modifier = Modifier.fillMaxWidth(),
                        testTag = "purchase_go_to_deposit"
                    )
                }
            }

            MachinaxCard {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Checkbox(
                        checked = acceptedDisclosure,
                        onCheckedChange = { acceptedDisclosure = it },
                        colors = CheckboxDefaults.colors(
                            checkedColor = NeonGreen,
                            uncheckedColor = SoftSage,
                            checkmarkColor = ObsidianBlack
                        ),
                        modifier = Modifier.testTag("purchase_disclosure_checkbox")
                    )
                    Spacer(Modifier.width(6.dp))
                    Text(
                        "I understand this is Demo Mode using simulated KSh balances, and that revenue-sharing distributions are non-guaranteed projections dependent on verified machine revenue.",
                        style = MaterialTheme.typography.bodySmall,
                        color = CrispWhite
                    )
                }
            }

            NeonPrimaryButton(
                text = if (isBusy) "Activating Contract..." else "Confirm & Activate Machine",
                onClick = { onConfirmPurchase(machine.id) },
                enabled = !isBusy && hasSufficientBalance && acceptedDisclosure,
                modifier = Modifier.fillMaxWidth(),
                testTag = "confirm_purchase_button"
            )
        }
    }
}

@Composable
fun EarningsCalculatorScreen(
    machines: List<MachinePackageEntity>,
    initialMachineId: String?,
    onBack: () -> Unit
) {
    val initialMachine = remember(machines, initialMachineId) {
        machines.firstOrNull { it.id == initialMachineId } ?: machines.firstOrNull()
    }

    var priceInput by rememberSaveable(initialMachine?.id) {
        mutableStateOf((initialMachine?.purchasePriceKes ?: 200.0).toInt().toString())
    }
    var totalPayoutInput by rememberSaveable(initialMachine?.id) {
        mutableStateOf((initialMachine?.estimatedTotalPayoutKes ?: 300.0).toInt().toString())
    }
    var daysSlider by rememberSaveable(initialMachine?.id) {
        mutableFloatStateOf((initialMachine?.durationDays ?: 12).toFloat())
    }

    val parsedPrice = priceInput.toDoubleOrNull()?.coerceAtLeast(0.0) ?: 0.0
    val parsedPayout = totalPayoutInput.toDoubleOrNull()?.coerceAtLeast(0.0) ?: 0.0
    val days = daysSlider.toInt().coerceIn(12, 30)

    val breakdown = EarningsBreakdown.calculate(
        purchasePriceKes = parsedPrice,
        estimatedTotalPayoutKes = parsedPayout,
        earningDays = days
    )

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
                title = "Earnings Calculator",
                subtitle = "Capital vs. Illustrative Projected Surplus",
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

            Text("Select Machine Preset", style = MaterialTheme.typography.titleSmall, color = SoftSage)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(machines, key = { it.id }) { m ->
                    FilterChip(
                        selected = priceInput == m.purchasePriceKes.toInt().toString() &&
                            totalPayoutInput == m.estimatedTotalPayoutKes.toInt().toString() &&
                            days == m.durationDays,
                        onClick = {
                            priceInput = m.purchasePriceKes.toInt().toString()
                            totalPayoutInput = m.estimatedTotalPayoutKes.toInt().toString()
                            daysSlider = m.durationDays.toFloat().coerceIn(12f, 30f)
                        },
                        label = { Text("${m.name.substringBefore(" ")} (${SecurityUtils.formatKesCompact(m.purchasePriceKes)})") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = NeonGreen,
                            selectedLabelColor = ObsidianBlack,
                            containerColor = ForestSurface,
                            labelColor = SoftSage
                        )
                    )
                }
            }

            MachinaxCard {
                OutlinedTextField(
                    value = priceInput,
                    onValueChange = { priceInput = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Purchase Capital (KSh)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("calc_price_input")
                )
                Spacer(Modifier.height(10.dp))
                OutlinedTextField(
                    value = totalPayoutInput,
                    onValueChange = { totalPayoutInput = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Total Projected Payout (KSh)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("calc_payout_input")
                )
                Spacer(Modifier.height(14.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text("Earning Duration", style = MaterialTheme.typography.titleSmall, color = CrispWhite)
                    Text("$days Days", style = MaterialTheme.typography.titleSmall, color = NeonGreen)
                }
                Slider(
                    value = daysSlider,
                    onValueChange = { daysSlider = it },
                    valueRange = 12f..30f,
                    steps = 17,
                    colors = SliderDefaults.colors(
                        thumbColor = NeonGreen,
                        activeTrackColor = NeonGreen,
                        inactiveTrackColor = ForestBorder
                    )
                )
            }

            HeroGradientCard {
                Text("ILLUSTRATIVE DAILY DISTRIBUTION", style = MaterialTheme.typography.labelMedium, color = SoftSage)
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "${SecurityUtils.formatKes(breakdown.illustrativeDailyDistributionKes)} / day",
                    style = MaterialTheme.typography.displaySmall,
                    color = NeonGreen
                )
                Text(
                    text = "Formula: ${SecurityUtils.formatKesCompact(breakdown.estimatedTotalPayoutKes)} ÷ ${breakdown.earningDays} earning days",
                    style = MaterialTheme.typography.bodySmall,
                    color = SoftSage
                )
                Spacer(Modifier.height(14.dp))
                HorizontalDivider(color = ForestBorder)
                Spacer(Modifier.height(12.dp))
                DetailKeyValueRow("Capital Allocation (Principal)", SecurityUtils.formatKes(breakdown.capitalKes))
                DetailKeyValueRow("Projected Surplus (Profit Share)", SecurityUtils.formatKes(breakdown.projectedSurplusKes), NeonGreen)
                DetailKeyValueRow("Estimated Total Payout", SecurityUtils.formatKes(breakdown.estimatedTotalPayoutKes))
                Spacer(Modifier.height(10.dp))
                CapitalProfitBar(breakdown.capitalPortionRatio)
            }

            MachinaxCard {
                Row(verticalAlignment = Alignment.Top) {
                    Icon(Icons.Default.Shield, contentDescription = null, tint = EmeraldAccent, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        "Compliance Notice: This calculator shows illustrative assumptions only. It does not guarantee fixed investment returns. Real distributions require verified business revenue and signed contracts.",
                        style = MaterialTheme.typography.bodySmall,
                        color = SoftSage
                    )
                }
            }
        }
    }
}

@Composable
fun CapitalProfitBar(capitalRatio: Float) {
    val safeCap = capitalRatio.coerceIn(0.05f, 1f)
    Column {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text("Capital ${(safeCap * 100).toInt()}%", style = MaterialTheme.typography.labelSmall, color = CrispWhite)
            Text("Projected Surplus ${((1f - safeCap) * 100).toInt()}%", style = MaterialTheme.typography.labelSmall, color = NeonGreen)
        }
        Spacer(Modifier.height(6.dp))
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(10.dp)
                .clip(RoundedCornerShape(50))
                .background(DeepForestBlack)
        ) {
            Box(
                modifier = Modifier
                    .weight(safeCap)
                    .height(10.dp)
                    .background(CrispWhite.copy(alpha = 0.85f))
            )
            val surplusWeight = (1f - safeCap).coerceAtLeast(0.001f)
            if (1f - safeCap > 0.01f) {
                Box(
                    modifier = Modifier
                        .weight(surplusWeight)
                        .height(10.dp)
                        .background(NeonGreen)
                )
            }
        }
    }
}

@Composable
fun DetailKeyValueRow(
    label: String,
    value: String,
    valueColor: androidx.compose.ui.graphics.Color = CrispWhite
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = SoftSage)
        Text(value, style = MaterialTheme.typography.titleSmall, color = valueColor, fontWeight = FontWeight.SemiBold)
    }
}

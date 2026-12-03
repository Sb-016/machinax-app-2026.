package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PrecisionManufacturing
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.PrecisionManufacturing
import androidx.compose.material.icons.outlined.Storefront
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.example.ui.screens.AccountVerificationScreen
import com.example.ui.screens.AdminDashboardScreen
import com.example.ui.screens.AdminLoginScreen
import com.example.ui.screens.AuthScreen
import com.example.ui.screens.DepositScreen
import com.example.ui.screens.EarningsCalculatorScreen
import com.example.ui.screens.HomeScreen
import com.example.ui.screens.LegalScreen
import com.example.ui.screens.MachineDetailScreen
import com.example.ui.screens.MarketplaceScreen
import com.example.ui.screens.MyMachinesScreen
import com.example.ui.screens.NotificationsScreen
import com.example.ui.screens.ProfileScreen
import com.example.ui.screens.PurchaseConfirmationScreen
import com.example.ui.screens.ReferralsScreen
import com.example.ui.screens.SecuritySettingsScreen
import com.example.ui.screens.SupportScreen
import com.example.ui.screens.TransactionHistoryScreen
import com.example.ui.screens.WalletScreen
import com.example.ui.screens.WithdrawScreen
import com.example.ui.theme.CrispWhite
import com.example.ui.theme.DeepForestBlack
import com.example.ui.theme.ForestSurfaceElevated
import com.example.ui.theme.MachinaxTheme
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.SoftSage
import com.example.ui.viewmodel.MachinaxViewModel

object MachinaxRoutes {
    const val AUTH = "auth"
    const val HOME = "home"
    const val MACHINES = "machines"
    const val MY_MACHINES = "my_machines"
    const val WALLET = "wallet"
    const val PROFILE = "profile"
    const val MACHINE_DETAIL = "machine_detail/{machineId}"
    const val PURCHASE_CONFIRM = "purchase_confirm/{machineId}"
    const val CALCULATOR = "calculator?machineId={machineId}"
    const val DEPOSIT = "deposit"
    const val WITHDRAW = "withdraw"
    const val REFERRALS = "referrals"
    const val NOTIFICATIONS = "notifications"
    const val SUPPORT = "support"
    const val VERIFICATION = "verification"
    const val SECURITY = "security"
    const val TRANSACTIONS = "transactions"
    const val LEGAL = "legal"
    const val ADMIN_PORTAL = "admin_portal"
}

private data class BottomTabItem(
    val route: String,
    val label: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val testTag: String
)

private val bottomTabs = listOf(
    BottomTabItem(MachinaxRoutes.HOME, "Home", Icons.Filled.Home, Icons.Outlined.Home, "nav_home"),
    BottomTabItem(MachinaxRoutes.MACHINES, "Machines", Icons.Filled.Storefront, Icons.Outlined.Storefront, "nav_machines"),
    BottomTabItem(MachinaxRoutes.MY_MACHINES, "My Machines", Icons.Filled.PrecisionManufacturing, Icons.Outlined.PrecisionManufacturing, "nav_my_machines"),
    BottomTabItem(MachinaxRoutes.WALLET, "Wallet", Icons.Filled.AccountBalanceWallet, Icons.Outlined.AccountBalanceWallet, "nav_wallet"),
    BottomTabItem(MachinaxRoutes.PROFILE, "Profile", Icons.Filled.Person, Icons.Outlined.Person, "nav_profile")
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MachinaxTheme {
                MachinaxApp()
            }
        }
    }
}

@Composable
fun MachinaxApp(vm: MachinaxViewModel = viewModel()) {
    val isReady by vm.isReady.collectAsStateWithLifecycle()
    val isBusy by vm.isBusy.collectAsStateWithLifecycle()
    val currentUser by vm.currentUser.collectAsStateWithLifecycle()
    val currentAdmin by vm.currentAdmin.collectAsStateWithLifecycle()
    val adminCount by vm.adminCount.collectAsStateWithLifecycle()
    val config by vm.platformConfig.collectAsStateWithLifecycle()
    val machines by vm.machines.collectAsStateWithLifecycle()
    val userMachines by vm.userMachines.collectAsStateWithLifecycle()
    val transactions by vm.transactions.collectAsStateWithLifecycle()
    val deposits by vm.deposits.collectAsStateWithLifecycle()
    val withdrawals by vm.withdrawals.collectAsStateWithLifecycle()
    val referrals by vm.referrals.collectAsStateWithLifecycle()
    val notifications by vm.notifications.collectAsStateWithLifecycle()
    val unreadNotifs by vm.unreadNotificationsCount.collectAsStateWithLifecycle()
    val supportTickets by vm.supportTickets.collectAsStateWithLifecycle()
    val announcements by vm.activeAnnouncements.collectAsStateWithLifecycle()

    val adminMetrics by vm.adminMetrics.collectAsStateWithLifecycle()
    val allUsers by vm.allUsers.collectAsStateWithLifecycle()
    val allDeposits by vm.allDeposits.collectAsStateWithLifecycle()
    val allWithdrawals by vm.allWithdrawals.collectAsStateWithLifecycle()
    val allTransactions by vm.allTransactions.collectAsStateWithLifecycle()
    val allSupportTickets by vm.allSupportTickets.collectAsStateWithLifecycle()
    val allAnnouncements by vm.allAnnouncements.collectAsStateWithLifecycle()
    val auditLogs by vm.auditLogs.collectAsStateWithLifecycle()

    val navController = rememberNavController()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(Unit) {
        vm.events.collect { msg ->
            snackbarHostState.showSnackbar(msg)
        }
    }

    if (!isReady) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(ObsidianBlack),
            contentAlignment = Alignment.Center
        ) {
            CircularProgressIndicator(color = NeonGreen)
        }
        return
    }

    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route
    val isAdminRoute = currentRoute == MachinaxRoutes.ADMIN_PORTAL
    val showBottomNav = currentUser != null &&
        !isAdminRoute &&
        bottomTabs.any { it.route == currentRoute }

    val navigateToTab: (String) -> Unit = { route ->
        navController.navigate(route) {
            popUpTo(navController.graph.findStartDestination().id) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }

    Scaffold(
        containerColor = ObsidianBlack,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        bottomBar = {
            BoxWithConstraints {
                val isCompact = maxWidth < 720.dp
                if (showBottomNav && isCompact) {
                    NavigationBar(
                        containerColor = DeepForestBlack,
                        windowInsets = WindowInsets.navigationBars
                    ) {
                        bottomTabs.forEach { tab ->
                            val selected = currentRoute == tab.route
                            NavigationBarItem(
                                selected = selected,
                                onClick = { navigateToTab(tab.route) },
                                icon = {
                                    Icon(
                                        imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                        contentDescription = tab.label
                                    )
                                },
                                label = { Text(tab.label, maxLines = 1) },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = NeonGreen,
                                    selectedTextColor = NeonGreen,
                                    unselectedIconColor = SoftSage,
                                    unselectedTextColor = SoftSage,
                                    indicatorColor = ForestSurfaceElevated
                                ),
                                modifier = Modifier.testTag(tab.testTag)
                            )
                        }
                    }
                }
            }
        }
    ) { innerPadding ->
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            val useRail = maxWidth >= 720.dp && showBottomNav
            Row(modifier = Modifier.fillMaxSize()) {
                if (useRail) {
                    NavigationRail(
                        containerColor = DeepForestBlack,
                        modifier = Modifier.windowInsetsPadding(WindowInsets.safeDrawing)
                    ) {
                        bottomTabs.forEach { tab ->
                            val selected = currentRoute == tab.route
                            NavigationRailItem(
                                selected = selected,
                                onClick = { navigateToTab(tab.route) },
                                icon = {
                                    Icon(
                                        imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                        contentDescription = tab.label
                                    )
                                },
                                label = { Text(tab.label) },
                                colors = NavigationRailItemDefaults.colors(
                                    selectedIconColor = NeonGreen,
                                    selectedTextColor = NeonGreen,
                                    unselectedIconColor = SoftSage,
                                    unselectedTextColor = SoftSage,
                                    indicatorColor = ForestSurfaceElevated
                                )
                            )
                        }
                    }
                }

                val startDestination = if (currentUser == null) MachinaxRoutes.AUTH else MachinaxRoutes.HOME

                NavHost(
                    navController = navController,
                    startDestination = startDestination,
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxSize()
                        .let { mod ->
                            if (currentRoute != MachinaxRoutes.AUTH && !isAdminRoute) {
                                mod.windowInsetsPadding(WindowInsets.safeDrawing)
                            } else mod
                        }
                ) {
                    composable(MachinaxRoutes.AUTH) {
                        LaunchedEffect(currentUser) {
                            if (currentUser != null) {
                                navController.navigate(MachinaxRoutes.HOME) {
                                    popUpTo(MachinaxRoutes.AUTH) { inclusive = true }
                                }
                            }
                        }
                        AuthScreen(
                            isBusy = isBusy,
                            onLogin = { id, pwd -> vm.loginUser(id, pwd) {} },
                            onRegister = { name, phone, email, pwd, ref ->
                                vm.registerUser(name, phone, email, pwd, ref) {}
                            },
                            onRecoverPassword = { email, phone, newPwd ->
                                vm.recoverPassword(email, phone, newPwd) {}
                            },
                            onDemoSignIn = { vm.loginDemoMember {} },
                            onOpenAdminPortal = { navController.navigate(MachinaxRoutes.ADMIN_PORTAL) }
                        )
                    }

                    composable(MachinaxRoutes.HOME) {
                        val user = currentUser
                        if (user == null) {
                            LaunchedEffect(Unit) {
                                navController.navigate(MachinaxRoutes.AUTH) {
                                    popUpTo(0) { inclusive = true }
                                }
                            }
                        } else {
                            HomeScreen(
                                user = user,
                                config = config,
                                userMachines = userMachines,
                                transactions = transactions,
                                announcements = announcements,
                                unreadNotificationsCount = unreadNotifs,
                                onOpenMarketplace = { navigateToTab(MachinaxRoutes.MACHINES) },
                                onOpenCalculator = { navController.navigate("calculator") },
                                onOpenWallet = { navigateToTab(MachinaxRoutes.WALLET) },
                                onOpenMyMachines = { navigateToTab(MachinaxRoutes.MY_MACHINES) },
                                onOpenNotifications = { navController.navigate(MachinaxRoutes.NOTIFICATIONS) },
                                onOpenVerification = { navController.navigate(MachinaxRoutes.VERIFICATION) },
                                onOpenTransactions = { navController.navigate(MachinaxRoutes.TRANSACTIONS) }
                            )
                        }
                    }

                    composable(MachinaxRoutes.MACHINES) {
                        MarketplaceScreen(
                            machines = machines,
                            onSelectMachine = { id -> navController.navigate("machine_detail/$id") },
                            onOpenCalculator = { machineId ->
                                val route = if (machineId != null) "calculator?machineId=$machineId" else "calculator"
                                navController.navigate(route)
                            }
                        )
                    }

                    composable(MachinaxRoutes.MY_MACHINES) {
                        MyMachinesScreen(
                            userMachines = userMachines,
                            onExploreMarketplace = { navigateToTab(MachinaxRoutes.MACHINES) }
                        )
                    }

                    composable(MachinaxRoutes.WALLET) {
                        val user = currentUser ?: return@composable
                        WalletScreen(
                            user = user,
                            config = config,
                            darajaReadiness = vm.darajaReadiness,
                            deposits = deposits,
                            withdrawals = withdrawals,
                            transactions = transactions,
                            onOpenDeposit = { navController.navigate(MachinaxRoutes.DEPOSIT) },
                            onOpenWithdraw = { navController.navigate(MachinaxRoutes.WITHDRAW) },
                            onOpenCalculator = { navController.navigate("calculator") },
                            onOpenFullTransactions = { navController.navigate(MachinaxRoutes.TRANSACTIONS) },
                            onSimulateCallback = { vm.simulateDarajaCallback(it) },
                            onVerifyDeposit = { vm.verifyDepositServerSide(it) }
                        )
                    }

                    composable(MachinaxRoutes.PROFILE) {
                        val user = currentUser ?: return@composable
                        ProfileScreen(
                            user = user,
                            unreadNotificationsCount = unreadNotifs,
                            onOpenVerification = { navController.navigate(MachinaxRoutes.VERIFICATION) },
                            onOpenSecurity = { navController.navigate(MachinaxRoutes.SECURITY) },
                            onOpenTransactions = { navController.navigate(MachinaxRoutes.TRANSACTIONS) },
                            onOpenReferrals = { navController.navigate(MachinaxRoutes.REFERRALS) },
                            onOpenNotifications = { navController.navigate(MachinaxRoutes.NOTIFICATIONS) },
                            onOpenSupport = { navController.navigate(MachinaxRoutes.SUPPORT) },
                            onOpenLegal = { navController.navigate(MachinaxRoutes.LEGAL) },
                            onOpenAdminPortal = { navController.navigate(MachinaxRoutes.ADMIN_PORTAL) },
                            onUpdateMpesaNumber = { vm.updateMpesaNumber(it) },
                            onLogout = {
                                vm.logoutMember()
                                navController.navigate(MachinaxRoutes.AUTH) {
                                    popUpTo(0) { inclusive = true }
                                }
                            }
                        )
                    }

                    composable(
                        route = MachinaxRoutes.MACHINE_DETAIL,
                        arguments = listOf(navArgument("machineId") { type = NavType.StringType })
                    ) { entry ->
                        val id = entry.arguments?.getString("machineId")
                        val machine = machines.firstOrNull { it.id == id }
                        MachineDetailScreen(
                            machine = machine,
                            onBack = { navController.popBackStack() },
                            onBuyClick = { mId -> navController.navigate("purchase_confirm/$mId") },
                            onOpenCalculator = { mId -> navController.navigate("calculator?machineId=$mId") }
                        )
                    }

                    composable(
                        route = MachinaxRoutes.PURCHASE_CONFIRM,
                        arguments = listOf(navArgument("machineId") { type = NavType.StringType })
                    ) { entry ->
                        val id = entry.arguments?.getString("machineId")
                        val machine = machines.firstOrNull { it.id == id }
                        PurchaseConfirmationScreen(
                            machine = machine,
                            user = currentUser,
                            isBusy = isBusy,
                            onBack = { navController.popBackStack() },
                            onGoToDeposit = { navController.navigate(MachinaxRoutes.DEPOSIT) },
                            onConfirmPurchase = { mId ->
                                vm.purchaseMachine(mId) {
                                    navigateToTab(MachinaxRoutes.MY_MACHINES)
                                }
                            }
                        )
                    }

                    composable(
                        route = MachinaxRoutes.CALCULATOR,
                        arguments = listOf(
                            navArgument("machineId") {
                                type = NavType.StringType
                                nullable = true
                                defaultValue = null
                            }
                        )
                    ) { entry ->
                        val mId = entry.arguments?.getString("machineId")
                        EarningsCalculatorScreen(
                            machines = machines,
                            initialMachineId = mId,
                            onBack = { navController.popBackStack() }
                        )
                    }

                    composable(MachinaxRoutes.DEPOSIT) {
                        val user = currentUser ?: return@composable
                        DepositScreen(
                            user = user,
                            deposits = deposits,
                            isBusy = isBusy,
                            onBack = { navController.popBackStack() },
                            onInitiateStkPush = { amt, phone -> vm.initiateMpesaDeposit(amt, phone) },
                            onSimulateCallback = { vm.simulateDarajaCallback(it) },
                            onVerifyDeposit = { vm.verifyDepositServerSide(it) }
                        )
                    }

                    composable(MachinaxRoutes.WITHDRAW) {
                        val user = currentUser ?: return@composable
                        WithdrawScreen(
                            user = user,
                            config = config,
                            withdrawals = withdrawals,
                            isBusy = isBusy,
                            onBack = { navController.popBackStack() },
                            onSubmitWithdrawal = { amt, phone, idemp ->
                                vm.requestWithdrawal(amt, phone, idemp) {
                                    navController.popBackStack()
                                }
                            }
                        )
                    }

                    composable(MachinaxRoutes.REFERRALS) {
                        val user = currentUser ?: return@composable
                        ReferralsScreen(
                            user = user,
                            config = config,
                            referrals = referrals,
                            onBack = { navController.popBackStack() },
                            onCopied = { vm.emitMessage(it) }
                        )
                    }

                    composable(MachinaxRoutes.NOTIFICATIONS) {
                        NotificationsScreen(
                            notifications = notifications,
                            onBack = { navController.popBackStack() },
                            onMarkAllRead = { vm.markNotificationsRead() }
                        )
                    }

                    composable(MachinaxRoutes.SUPPORT) {
                        SupportScreen(
                            tickets = supportTickets,
                            isBusy = isBusy,
                            onBack = { navController.popBackStack() },
                            onSubmitTicket = { sub, cat, msg ->
                                vm.submitSupportTicket(sub, cat, msg) {}
                            }
                        )
                    }

                    composable(MachinaxRoutes.VERIFICATION) {
                        val user = currentUser ?: return@composable
                        AccountVerificationScreen(
                            user = user,
                            isBusy = isBusy,
                            onBack = { navController.popBackStack() },
                            onSubmitVerification = { doc, otpOk ->
                                vm.submitVerification(doc, otpOk) { navController.popBackStack() }
                            }
                        )
                    }

                    composable(MachinaxRoutes.SECURITY) {
                        val user = currentUser ?: return@composable
                        SecuritySettingsScreen(
                            user = user,
                            isBusy = isBusy,
                            onBack = { navController.popBackStack() },
                            onChangePassword = { cur, next ->
                                vm.changePassword(cur, next) {}
                            }
                        )
                    }

                    composable(MachinaxRoutes.TRANSACTIONS) {
                        TransactionHistoryScreen(
                            transactions = transactions,
                            onBack = { navController.popBackStack() }
                        )
                    }

                    composable(MachinaxRoutes.LEGAL) {
                        LegalScreen(onBack = { navController.popBackStack() })
                    }

                    composable(MachinaxRoutes.ADMIN_PORTAL) {
                        val admin = currentAdmin
                        if (admin == null) {
                            AdminLoginScreen(
                                adminCount = adminCount,
                                isBusy = isBusy,
                                onBack = { navController.popBackStack() },
                                onClaimFirstAdmin = { name, email, pwd ->
                                    vm.claimFirstAdmin(name, email, pwd) {}
                                },
                                onLoginAdmin = { email, pwd ->
                                    vm.loginAdmin(email, pwd) {}
                                }
                            )
                        } else {
                            AdminDashboardScreen(
                                admin = admin,
                                metrics = adminMetrics,
                                config = config,
                                users = allUsers,
                                machines = machines,
                                deposits = allDeposits,
                                withdrawals = allWithdrawals,
                                transactions = allTransactions,
                                supportTickets = allSupportTickets,
                                announcements = allAnnouncements,
                                auditLogs = auditLogs,
                                isBusy = isBusy,
                                onBackToApp = { navController.popBackStack() },
                                onLogoutAdmin = { vm.logoutAdmin() },
                                onRunDistributionCycle = { vm.runVerifiedDistributionCycle() },
                                onSimulateCallback = { vm.simulateDarajaCallback(it) },
                                onVerifyDeposit = { vm.verifyDepositServerSide(it) },
                                onFailDeposit = { id, rsn -> vm.failDeposit(id, rsn) },
                                onApproveWithdrawal = { vm.approveWithdrawal(it) },
                                onRejectWithdrawal = { id, rsn -> vm.rejectWithdrawal(id, rsn) },
                                onMarkWithdrawalPaid = { id, rcpt -> vm.markWithdrawalPaid(id, rcpt) },
                                onUpdateMachine = { m, p, d, pay, u, act ->
                                    vm.updateMachinePackage(m, p, d, pay, u, act)
                                },
                                onUpdateConfig = { vm.updatePlatformConfig(it) },
                                onToggleSuspendUser = { uid, sus, rsn -> vm.toggleUserSuspension(uid, sus, rsn) },
                                onVerifyUserKyc = { vm.adminVerifyUser(it) },
                                onPublishAnnouncement = { t, b, s -> vm.publishAnnouncement(t, b, s) },
                                onReplySupport = { t, r, res -> vm.replySupportTicket(t, r, res) },
                                onCreateSecondaryAdmin = { n, e, role, pwd ->
                                    vm.createSecondaryAdmin(n, e, role, pwd)
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}

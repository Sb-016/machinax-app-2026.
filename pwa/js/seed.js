import { generateSaltHex, hashPassword, sha256Hex } from "./security.js";

export const DEMO_USER_ID = "USR_DEMO_WANJIKU";

export const MACHINE_CATEGORIES = [
  { id: "STARTER", label: "Starter" },
  { id: "STANDARD", label: "Standard" },
  { id: "ADVANCED", label: "Advanced" },
  { id: "PREMIUM", label: "Premium" },
  { id: "VIP", label: "VIP" },
  { id: "ENTERPRISE", label: "Enterprise" }
];

export const ADMIN_ROLES = [
  { id: "SUPER_ADMIN", label: "Super Admin" },
  { id: "FINANCE_ADMIN", label: "Finance Admin" },
  { id: "OPERATIONS_ADMIN", label: "Operations Admin" }
];

export function initialPlatformConfig() {
  return {
    id: 1,
    isDemoMode: true,
    minWithdrawalKes: 250,
    maxPlatformDailyWithdrawalKes: 350000,
    withdrawalDayOne: "Tuesday",
    withdrawalDayTwo: "Friday",
    marketingBudgetKes: 500000,
    marketingBudgetSpentKes: 1500,
    referralBonusKes: 150,
    verifiedBusinessRevenueKes: 1480000,
    operatingExpensesKes: 435000
  };
}

export function initialMachines() {
  return [
    {
      id: "MCH_01",
      code: "MX-ST-200",
      name: "Solar Micro-Charger Node",
      category: "STARTER",
      purchasePriceKes: 200,
      durationDays: 12,
      estimatedTotalPayoutKes: 300,
      projectedDailyDistributionKes: 25,
      description: "Compact 40W solar phone & lantern charging telemetry node deployed at peri-urban Kenyan boda-boda stages.",
      revenueSourceSummary: "Pay-per-charge kiosk micro-fees collected via till & telemetry logs.",
      contractTerms: "12-day revenue-sharing agreement. Illustrative payout includes KSh 200 capital allocation plus KSh 100 projected surplus subject to verified stage revenue.",
      availableUnits: 120,
      totalSoldUnits: 42,
      visualType: "SOLAR_MICRO_CHARGER",
      tierImageKey: "starter",
      isActive: true
    },
    {
      id: "MCH_02",
      code: "MX-ST-500",
      name: "Kiosk POS Telemetry Unit",
      category: "STARTER",
      purchasePriceKes: 500,
      durationDays: 12,
      estimatedTotalPayoutKes: 720,
      projectedDailyDistributionKes: 60,
      description: "Smart merchant inventory and M-Pesa receipt terminal leased to neighborhood dukas in Nairobi and Kisumu.",
      revenueSourceSummary: "Daily merchant SaaS & transaction telemetry service fees.",
      contractTerms: "12-day cycle. Capital KSh 500 + illustrative surplus KSh 220 contingent on verified merchant SaaS collections.",
      availableUnits: 85,
      totalSoldUnits: 31,
      visualType: "POS_TELEMETRY_UNIT",
      tierImageKey: "starter",
      isActive: true
    },
    {
      id: "MCH_03",
      code: "MX-SD-1500",
      name: "Edge Wi-Fi Hotspot Pod",
      category: "STANDARD",
      purchasePriceKes: 1500,
      durationDays: 14,
      estimatedTotalPayoutKes: 2100,
      projectedDailyDistributionKes: 150,
      description: "High-efficiency fiber-backed community Wi-Fi router delivering affordable KSh 10 daily bundles across estates.",
      revenueSourceSummary: "Prepaid hotspot voucher sales settled daily into operations treasury.",
      contractTerms: "14-day revenue-share term. Illustrative KSh 1,500 capital + KSh 600 projected surplus backed by voucher revenue.",
      availableUnits: 60,
      totalSoldUnits: 24,
      visualType: "EDGE_WIFI_POD",
      tierImageKey: "starter",
      isActive: true
    },
    {
      id: "MCH_04",
      code: "MX-SD-3500",
      name: "Smart Water Dispensing Meter",
      category: "STANDARD",
      purchasePriceKes: 3500,
      durationDays: 16,
      estimatedTotalPayoutKes: 4960,
      projectedDailyDistributionKes: 310,
      description: "Automated UV-purified water ATM meter providing M-Pesa pay-as-you-fetch clean water in high-density wards.",
      revenueSourceSummary: "Per-liter clean water dispensing revenue verified via flow sensors.",
      contractTerms: "16-day operational share. KSh 3,500 capital + KSh 1,460 illustrative surplus based on metered water sales.",
      availableUnits: 42,
      totalSoldUnits: 19,
      visualType: "SMART_WATER_METER",
      tierImageKey: "starter",
      isActive: true
    },
    {
      id: "MCH_05",
      code: "MX-AD-7500",
      name: "Agri-Cold Milk Chiller Node",
      category: "ADVANCED",
      purchasePriceKes: 7500,
      durationDays: 18,
      estimatedTotalPayoutKes: 10800,
      projectedDailyDistributionKes: 600,
      description: "Solar-assisted dairy cooling unit preserving morning milk harvests for cooperative farmers in Kiambu and Eldoret.",
      revenueSourceSummary: "Per-liter cooperative chilling service fee & spoilage reduction contract.",
      contractTerms: "18-day revenue-share schedule. KSh 7,500 capital + KSh 3,300 illustrative surplus tied to dairy throughput.",
      availableUnits: 28,
      totalSoldUnits: 14,
      visualType: "AGRI_MILK_CHILLER",
      tierImageKey: "industrial",
      isActive: true
    },
    {
      id: "MCH_06",
      code: "MX-AD-15000",
      name: "Boda EV Battery Swap Bay",
      category: "ADVANCED",
      purchasePriceKes: 15000,
      durationDays: 20,
      estimatedTotalPayoutKes: 22000,
      projectedDailyDistributionKes: 1100,
      description: "Dual-slot lithium battery fast-swap cabinet serving electric boda-boda riders on high-traffic Nairobi corridors.",
      revenueSourceSummary: "Rider battery swap fees reconciled against grid & solar energy costs.",
      contractTerms: "20-day contract. KSh 15,000 capital + KSh 7,000 illustrative surplus dependent on verified daily swaps.",
      availableUnits: 18,
      totalSoldUnits: 11,
      visualType: "EV_BATTERY_SWAP",
      tierImageKey: "industrial",
      isActive: true
    },
    {
      id: "MCH_07",
      code: "MX-PR-25000",
      name: "Automated Grain Milling Hub",
      category: "PREMIUM",
      purchasePriceKes: 25000,
      durationDays: 22,
      estimatedTotalPayoutKes: 36300,
      projectedDailyDistributionKes: 1650,
      description: "IoT-monitored commercial posho & flour milling assembly serving regional agro-processors in Nakuru.",
      revenueSourceSummary: "Kilogram milling toll fees audited by IoT load-cell counters.",
      contractTerms: "22-day cycle. KSh 25,000 capital + KSh 11,300 illustrative surplus subject to mill throughput.",
      availableUnits: 14,
      totalSoldUnits: 7,
      visualType: "GRAIN_MILLING_HUB",
      tierImageKey: "industrial",
      isActive: true
    },
    {
      id: "MCH_08",
      code: "MX-PR-40000",
      name: "Solar Cold-Chain Storage Pod",
      category: "PREMIUM",
      purchasePriceKes: 40000,
      durationDays: 24,
      estimatedTotalPayoutKes: 58800,
      projectedDailyDistributionKes: 2450,
      description: "Off-grid walk-in produce refrigeration unit serving horticultural exporters in Naivasha and Meru.",
      revenueSourceSummary: "Crate storage lease revenue from verified agribusiness off-takers.",
      contractTerms: "24-day contract. KSh 40,000 capital + KSh 18,800 illustrative surplus backed by cold-room leases.",
      availableUnits: 10,
      totalSoldUnits: 5,
      visualType: "SOLAR_COLD_STORAGE",
      tierImageKey: "industrial",
      isActive: true
    },
    {
      id: "MCH_09",
      code: "MX-VP-60000",
      name: "5G Micro-Relay Telecom Rack",
      category: "VIP",
      purchasePriceKes: 60000,
      durationDays: 26,
      estimatedTotalPayoutKes: 88400,
      projectedDailyDistributionKes: 3400,
      description: "Rooftop carrier-neutral micro-cell backhaul node leasing bandwidth capacity in dense commercial districts.",
      revenueSourceSummary: "Monthly & daily wholesale carrier backhaul SLA payments.",
      contractTerms: "26-day VIP share. KSh 60,000 capital + KSh 28,400 illustrative surplus tied to uptime SLAs.",
      availableUnits: 6,
      totalSoldUnits: 4,
      visualType: "TELECOM_MICRO_RELAY",
      tierImageKey: "enterprise",
      isActive: true
    },
    {
      id: "MCH_10",
      code: "MX-VP-75000",
      name: "Commercial CNC Fabrication Unit",
      category: "VIP",
      purchasePriceKes: 75000,
      durationDays: 28,
      estimatedTotalPayoutKes: 112000,
      projectedDailyDistributionKes: 4000,
      description: "Precision multi-axis industrial router producing furniture & metal components for Nairobi Industrial Area SMEs.",
      revenueSourceSummary: "B2B fabrication job-hour billing & enterprise production contracts.",
      contractTerms: "28-day agreement. KSh 75,000 capital + KSh 37,000 illustrative surplus contingent on job utilization.",
      availableUnits: 5,
      totalSoldUnits: 3,
      visualType: "CNC_FABRICATION_UNIT",
      tierImageKey: "enterprise",
      isActive: true
    },
    {
      id: "MCH_11",
      code: "MX-EN-90000",
      name: "Bio-Gas Micro-Grid Plant",
      category: "ENTERPRISE",
      purchasePriceKes: 90000,
      durationDays: 30,
      estimatedTotalPayoutKes: 135000,
      projectedDailyDistributionKes: 4500,
      description: "Clean anaerobic agricultural waste-to-power generator supplying captive electricity to rural tea & flower farms.",
      revenueSourceSummary: "Power Purchase Agreement (PPA) kWh billing & bio-fertilizer sales.",
      contractTerms: "30-day enterprise cycle. KSh 90,000 capital + KSh 45,000 illustrative surplus backed by farm PPAs.",
      availableUnits: 3,
      totalSoldUnits: 2,
      visualType: "BIOGAS_MICRO_GRID",
      tierImageKey: "enterprise",
      isActive: true
    },
    {
      id: "MCH_12",
      code: "MX-EN-100000",
      name: "Industrial Edge Data Vault",
      category: "ENTERPRISE",
      purchasePriceKes: 100000,
      durationDays: 30,
      estimatedTotalPayoutKes: 150000,
      projectedDailyDistributionKes: 5000,
      description: "Liquid-cooled modular compute & encrypted backup cluster hosted in Tier-III Kenyan data center racks.",
      revenueSourceSummary: "Enterprise colocation, GPU inference & sovereign backup contracts.",
      contractTerms: "30-day flagship share. KSh 100,000 capital + KSh 50,000 illustrative surplus subject to verified rack revenue.",
      availableUnits: 2,
      totalSoldUnits: 1,
      visualType: "INDUSTRIAL_DATA_VAULT",
      tierImageKey: "enterprise",
      isActive: true
    }
  ];
}

export async function createInitialSeedBundle() {
  const now = Date.now();
  const dayMs = 86400000;
  const hourMs = 3600000;

  const salt1 = generateSaltHex();
  const salt2 = generateSaltHex();
  // Demo accounts only use random ephemeral demo hashes; Demo Member login uses explicit one-tap demo session
  const hash1 = await hashPassword(generateSaltHex(12), salt1);
  const hash2 = await hashPassword(generateSaltHex(12), salt2);

  const users = [
    {
      id: DEMO_USER_ID,
      memberId: "MX-KE-26-4819",
      fullName: "Wanjiku Kamau",
      phoneNumber: "+254712345678",
      email: "wanjiku@machinax.co.ke",
      passwordHash: hash1,
      passwordSalt: salt1,
      verificationStatus: "VERIFIED",
      kycDocumentRef: "KE-ID-2948****",
      mpesaNumber: "+254712345678",
      availableBalanceKes: 6450,
      pendingBalanceKes: 500,
      verifiedDepositsKes: 12000,
      totalDistributionsKes: 4925,
      totalWithdrawalsKes: 1500,
      totalInvestedKes: 9200,
      referralCode: "MX-WANJ882",
      referredByCode: null,
      referralBonusEarnedKes: 300,
      isSuspended: false,
      suspensionReason: "",
      createdAt: now - 14 * dayMs
    },
    {
      id: "USR_DEMO_OMONDI",
      memberId: "MX-KE-26-5104",
      fullName: "Brian Omondi",
      phoneNumber: "+254722987654",
      email: "brian.omondi@machinax.co.ke",
      passwordHash: hash2,
      passwordSalt: salt2,
      verificationStatus: "VERIFIED",
      kycDocumentRef: "KE-ID-3182****",
      mpesaNumber: "+254722987654",
      availableBalanceKes: 4200,
      pendingBalanceKes: 0,
      verifiedDepositsKes: 20000,
      totalDistributionsKes: 6600,
      totalWithdrawalsKes: 4000,
      totalInvestedKes: 15000,
      referralCode: "MX-BRIA304",
      referredByCode: "MX-WANJ882",
      referralBonusEarnedKes: 0,
      isSuspended: false,
      suspensionReason: "",
      createdAt: now - 10 * dayMs
    }
  ];

  const userMachines = [
    {
      id: "UM_001",
      userId: DEMO_USER_ID,
      machineId: "MCH_05",
      machineName: "Agri-Cold Milk Chiller Node",
      category: "ADVANCED",
      visualType: "AGRI_MILK_CHILLER",
      purchasePriceKes: 7500,
      durationDays: 18,
      estimatedTotalPayoutKes: 10800,
      projectedDailyDistributionKes: 600,
      actualDistributedKes: 3600,
      daysPaid: 6,
      purchasedAt: now - 6 * dayMs,
      completedAt: null,
      isCompleted: false,
      contractReference: "CNT-MX-2026-0194"
    },
    {
      id: "UM_002",
      userId: DEMO_USER_ID,
      machineId: "MCH_03",
      machineName: "Edge Wi-Fi Hotspot Pod",
      category: "STANDARD",
      visualType: "EDGE_WIFI_POD",
      purchasePriceKes: 1500,
      durationDays: 14,
      estimatedTotalPayoutKes: 2100,
      projectedDailyDistributionKes: 150,
      actualDistributedKes: 1050,
      daysPaid: 7,
      purchasedAt: now - 7 * dayMs,
      completedAt: null,
      isCompleted: false,
      contractReference: "CNT-MX-2026-0171"
    },
    {
      id: "UM_003",
      userId: DEMO_USER_ID,
      machineId: "MCH_01",
      machineName: "Solar Micro-Charger Node",
      category: "STARTER",
      visualType: "SOLAR_MICRO_CHARGER",
      purchasePriceKes: 200,
      durationDays: 12,
      estimatedTotalPayoutKes: 300,
      projectedDailyDistributionKes: 25,
      actualDistributedKes: 275,
      daysPaid: 12,
      purchasedAt: now - 13 * dayMs,
      completedAt: now - 1 * dayMs,
      isCompleted: true,
      contractReference: "CNT-MX-2026-0098"
    },
    {
      id: "UM_004",
      userId: "USR_DEMO_OMONDI",
      machineId: "MCH_06",
      machineName: "Boda EV Battery Swap Bay",
      category: "ADVANCED",
      visualType: "EV_BATTERY_SWAP",
      purchasePriceKes: 15000,
      durationDays: 20,
      estimatedTotalPayoutKes: 22000,
      projectedDailyDistributionKes: 1100,
      actualDistributedKes: 6600,
      daysPaid: 6,
      purchasedAt: now - 6 * dayMs,
      completedAt: null,
      isCompleted: false,
      contractReference: "CNT-MX-2026-0205"
    }
  ];

  const transactions = [
    {
      id: "TX_001",
      userId: DEMO_USER_ID,
      type: "REVENUE_DISTRIBUTION",
      amountKes: 750,
      balanceAfterKes: 6450,
      status: "VERIFIED",
      referenceCode: "DIST-2026-8841",
      description: "Daily verified distribution (Agri-Cold Chiller + Edge Wi-Fi)",
      isSimulated: true,
      immutableHash: await sha256Hex("TX_001|750.0|DIST-2026-8841"),
      createdAt: now - 3 * hourMs
    },
    {
      id: "TX_002",
      userId: DEMO_USER_ID,
      type: "WITHDRAWAL_REQUEST",
      amountKes: 500,
      balanceAfterKes: 5700,
      status: "PENDING",
      referenceCode: "WD-REQ-7712",
      description: "Pending M-Pesa withdrawal (Tuesday/Friday payout window)",
      isSimulated: true,
      immutableHash: await sha256Hex("TX_002|500.0|WD-REQ-7712"),
      createdAt: now - 18 * hourMs
    },
    {
      id: "TX_003",
      userId: DEMO_USER_ID,
      type: "REFERRAL_MARKETING_BONUS",
      amountKes: 150,
      balanceAfterKes: 6200,
      status: "VERIFIED",
      referenceCode: "MKT-REF-3304",
      description: "Approved Marketing Budget bonus for referring Brian Omondi",
      isSimulated: true,
      immutableHash: await sha256Hex("TX_003|150.0|MKT-REF-3304"),
      createdAt: now - 48 * hourMs
    },
    {
      id: "TX_004",
      userId: DEMO_USER_ID,
      type: "MACHINE_PURCHASE",
      amountKes: 7500,
      balanceAfterKes: 6050,
      status: "COMPLETED",
      referenceCode: "CNT-MX-2026-0194",
      description: "Purchased Agri-Cold Milk Chiller Node (18-day contract)",
      isSimulated: true,
      immutableHash: await sha256Hex("TX_004|7500.0|CNT-MX-2026-0194"),
      createdAt: now - 144 * hourMs
    },
    {
      id: "TX_005",
      userId: DEMO_USER_ID,
      type: "DEPOSIT",
      amountKes: 12000,
      balanceAfterKes: 13550,
      status: "VERIFIED",
      referenceCode: "SIM-DAR-8920KL",
      description: "Verified Demo M-Pesa Daraja STK deposit",
      isSimulated: true,
      immutableHash: await sha256Hex("TX_005|12000.0|SIM-DAR-8920KL"),
      createdAt: now - 160 * hourMs
    }
  ];

  const deposits = [
    {
      id: "DEP_001",
      userId: DEMO_USER_ID,
      userName: "Wanjiku Kamau",
      mpesaPhone: "+254712345678",
      amountKes: 12000,
      checkoutRequestId: "ws_CO_DEMO_01192837",
      merchantRequestId: "29115-34620561-1",
      mpesaReceiptNumber: "SIM-DAR-8920KL",
      status: "VERIFIED_CREDITED",
      callbackPayloadJson: "{\"ResultCode\":0,\"ResultDesc\":\"Demo callback verified\"}",
      failureReason: "",
      isSimulated: true,
      createdAt: now - 160 * hourMs,
      verifiedAt: now - 159 * hourMs,
      verifiedByAdmin: "SYSTEM_RECONCILER"
    },
    {
      id: "DEP_002",
      userId: "USR_DEMO_OMONDI",
      userName: "Brian Omondi",
      mpesaPhone: "+254722987654",
      amountKes: 2500,
      checkoutRequestId: "ws_CO_DEMO_88412093",
      merchantRequestId: "29115-99412041-2",
      mpesaReceiptNumber: "SIM-DAR-9914MP",
      status: "CALLBACK_RECEIVED",
      callbackPayloadJson: "{\"ResultCode\":0,\"ResultDesc\":\"Awaiting admin reconciliation\"}",
      failureReason: "",
      isSimulated: true,
      createdAt: now - 2 * hourMs,
      verifiedAt: null,
      verifiedByAdmin: null
    }
  ];

  const withdrawals = [
    {
      id: "WD_001",
      userId: DEMO_USER_ID,
      userName: "Wanjiku Kamau",
      mpesaPhone: "+254712345678",
      amountKes: 500,
      status: "PENDING_APPROVAL",
      idempotencyKey: "IDEMP-WD-001",
      scheduledWindow: "Tuesday & Friday Payout Window",
      adminNote: "",
      rejectionReason: "",
      mpesaB2cReceipt: "",
      isSimulated: true,
      requestedAt: now - 18 * hourMs,
      processedAt: null,
      processedByAdmin: null
    },
    {
      id: "WD_002",
      userId: DEMO_USER_ID,
      userName: "Wanjiku Kamau",
      mpesaPhone: "+254712345678",
      amountKes: 1500,
      status: "PAID",
      idempotencyKey: "IDEMP-WD-002",
      scheduledWindow: "Friday Payout Window",
      adminNote: "Disbursed via simulated B2C queue",
      rejectionReason: "",
      mpesaB2cReceipt: "SIM-B2C-4410QZ",
      isSimulated: true,
      requestedAt: now - 96 * hourMs,
      processedAt: now - 90 * hourMs,
      processedByAdmin: "FINANCE_DESK"
    }
  ];

  const referrals = [
    {
      id: "REF_001",
      referrerUserId: DEMO_USER_ID,
      referredUserId: "USR_DEMO_OMONDI",
      referredMemberName: "Brian Omondi",
      referredMemberId: "MX-KE-26-5104",
      referralCode: "MX-WANJ882",
      bonusAmountKes: 150,
      budgetSource: "Approved Marketing Budget (Never Member Deposits)",
      status: "CREDITED",
      createdAt: now - 10 * dayMs
    }
  ];

  const notifications = [
    {
      id: "NOTIF_01",
      userId: DEMO_USER_ID,
      title: "Demo Mode Active",
      message: "MACHINAX PWA is running in clearly labelled Demo Mode. All KSh balances and M-Pesa events are simulated until live Daraja credentials and contracts are enabled.",
      category: "COMPLIANCE",
      isRead: false,
      createdAt: now - 1 * hourMs
    },
    {
      id: "NOTIF_02",
      userId: DEMO_USER_ID,
      title: "Verified Distribution Credited",
      message: "KSh 750.00 (simulated) was credited from verified machine revenue across 2 active contracts.",
      category: "DISTRIBUTION",
      isRead: false,
      createdAt: now - 3 * hourMs
    },
    {
      id: "NOTIF_03",
      userId: DEMO_USER_ID,
      title: "Twice-Weekly Withdrawal Schedule",
      message: "Withdrawal requests are reviewed and processed on Tuesdays and Fridays. Minimum KSh 250.",
      category: "PAYOUT",
      isRead: true,
      createdAt: now - 24 * hourMs
    }
  ];

  const supportTickets = [
    {
      id: "SUP_001",
      userId: DEMO_USER_ID,
      userName: "Wanjiku Kamau",
      subject: "Daraja M-Pesa Callback Verification",
      category: "Wallet & Deposits",
      message: "How long does server-side reconciliation take after an STK Push callback?",
      status: "RESOLVED",
      adminReply: "In live operations, Daraja callbacks are verified within 30 seconds by our webhook signature & amount reconciler. In Demo Mode, you can trigger and verify simulated callbacks directly from Wallet or the Admin Console.",
      createdAt: now - 72 * hourMs,
      updatedAt: now - 70 * hourMs
    }
  ];

  const announcements = [
    {
      id: "ANN_01",
      title: "Demo Sandbox & Legal Readiness Notice",
      body: "Balances and transactions are simulated for demonstration. Real M-Pesa deposits launch only after Daraja production keys, revenue contracts, and compliance approvals are active.",
      severity: "NOTICE",
      isActive: true,
      createdByAdmin: "System Compliance",
      createdAt: now - 12 * hourMs
    }
  ];

  const auditLogs = [
    {
      id: "AUD_001",
      actorId: "SYSTEM",
      actorRole: "COMPLIANCE_ENGINE",
      action: "DEMO_MODE_INITIALIZED",
      targetEntity: "platform_config",
      details: "Platform initialized in Demo Mode with KSh 250 min withdrawal, KSh 350,000/day cap, Tue/Fri schedule.",
      checksum: await sha256Hex("AUD_001|DEMO_MODE_INITIALIZED"),
      createdAt: now - 14 * dayMs
    },
    {
      id: "AUD_002",
      actorId: DEMO_USER_ID,
      actorRole: "MEMBER",
      action: "MACHINE_CONTRACT_SIGNED",
      targetEntity: "UM_001",
      details: "Signed CNT-MX-2026-0194 for Agri-Cold Milk Chiller Node (KSh 7,500 simulated).",
      checksum: await sha256Hex("AUD_002|MACHINE_CONTRACT_SIGNED|UM_001"),
      createdAt: now - 6 * dayMs
    }
  ];

  return {
    platformConfig: initialPlatformConfig(),
    machines: initialMachines(),
    users,
    admins: [],
    userMachines,
    transactions,
    deposits,
    withdrawals,
    referrals,
    notifications,
    supportTickets,
    announcements,
    auditLogs
  };
}

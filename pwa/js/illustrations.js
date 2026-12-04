import { escapeHtml, formatDateTime, formatKesCompact } from "./security.js";

const MACHINE_THEMES = {
  SOLAR_MICRO_CHARGER: {
    image: "./assets/images/machines/mch-01.jpg",
    accent: "#F59E0B",
    badgeBg: "rgba(245, 158, 11, 0.16)",
    hardwareLabel: "SOLAR NODE"
  },
  POS_TELEMETRY_UNIT: {
    image: "./assets/images/machines/mch-02.jpg",
    accent: "#38BDF8",
    badgeBg: "rgba(56, 189, 248, 0.16)",
    hardwareLabel: "SMART POS"
  },
  EDGE_WIFI_POD: {
    image: "./assets/images/machines/mch-03.jpg",
    accent: "#FB7185",
    badgeBg: "rgba(251, 113, 133, 0.16)",
    hardwareLabel: "WI-FI POD"
  },
  SMART_WATER_METER: {
    image: "./assets/images/machines/mch-04.jpg",
    accent: "#22D3EE",
    badgeBg: "rgba(34, 211, 238, 0.16)",
    hardwareLabel: "WATER ATM"
  },
  AGRI_MILK_CHILLER: {
    image: "./assets/images/machines/mch-05.jpg",
    accent: "#10B981",
    badgeBg: "rgba(16, 185, 129, 0.16)",
    hardwareLabel: "MILK CHILLER"
  },
  EV_BATTERY_SWAP: {
    image: "./assets/images/machines/mch-06.jpg",
    accent: "#F87171",
    badgeBg: "rgba(248, 113, 113, 0.16)",
    hardwareLabel: "EV SWAP BAY"
  },
  GRAIN_MILLING_HUB: {
    image: "./assets/images/machines/mch-07.jpg",
    accent: "#FB923C",
    badgeBg: "rgba(251, 146, 60, 0.16)",
    hardwareLabel: "GRAIN MILL"
  },
  SOLAR_COLD_STORAGE: {
    image: "./assets/images/machines/mch-08.jpg",
    accent: "#2DD4BF",
    badgeBg: "rgba(45, 212, 191, 0.16)",
    hardwareLabel: "COLD STORAGE"
  },
  TELECOM_MICRO_RELAY: {
    image: "./assets/images/machines/mch-09.jpg",
    accent: "#C084FC",
    badgeBg: "rgba(192, 132, 252, 0.16)",
    hardwareLabel: "5G RELAY"
  },
  CNC_FABRICATION_UNIT: {
    image: "./assets/images/machines/mch-10.jpg",
    accent: "#FBBF24",
    badgeBg: "rgba(251, 191, 36, 0.16)",
    hardwareLabel: "CNC ROUTER"
  },
  BIOGAS_MICRO_GRID: {
    image: "./assets/images/machines/mch-11.jpg",
    accent: "#A3E635",
    badgeBg: "rgba(163, 230, 53, 0.16)",
    hardwareLabel: "BIOGAS GRID"
  },
  INDUSTRIAL_DATA_VAULT: {
    image: "./assets/images/machines/mch-12.jpg",
    accent: "#FACC15",
    badgeBg: "rgba(250, 204, 21, 0.16)",
    hardwareLabel: "DATA VAULT"
  }
};

export function machineThemeFor(machine) {
  const byVisual = MACHINE_THEMES[machine?.visualType];
  if (byVisual) return byVisual;
  return {
    image: tierImageForKey(machine?.tierImageKey),
    accent: "#00FF7F",
    badgeBg: "rgba(0, 255, 127, 0.16)",
    hardwareLabel: machine?.category || "HARDWARE"
  };
}

export function tierImageForKey(key) {
  switch (String(key || "").toLowerCase()) {
    case "starter":
      return "./assets/images/tier-starter.jpg";
    case "industrial":
      return "./assets/images/tier-industrial.jpg";
    default:
      return "./assets/images/tier-enterprise.jpg";
  }
}

export function machineSvgBlueprint(visualType) {
  const theme = MACHINE_THEMES[visualType] || { accent: "#00FF7F" };
  return `
    <svg viewBox="0 0 160 160" aria-hidden="true">
      <defs>
        <radialGradient id="aura-${escapeHtml(visualType || "default")}" cx="50%" cy="52%" r="50%">
          <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="80" cy="82" r="68" fill="url(#aura-${escapeHtml(visualType || "default")})"/>
    </svg>`;
}

export function machineArtHtml(machine, widthPx = 122, heightPx = 122, badgeOverride = null, options = {}) {
  const theme = machineThemeFor(machine);
  const badge = badgeOverride || machine.code || "";
  const fullWidth = Boolean(options.fullWidth);
  const sizeStyle = fullWidth ? `width:100%;height:${heightPx}px;` : `width:${widthPx}px;height:${heightPx}px;`;
  const fitClass = fullWidth ? "machine-art-hero" : "";
  return `
    <div class="machine-art ${fitClass}" style="${sizeStyle}border-color:${theme.accent}66;box-shadow:0 10px 26px -12px ${theme.accent}77;">
      <div class="machine-art-glow" style="background:radial-gradient(circle at 50% 45%, ${theme.accent}2B 0%, rgba(8,14,11,0) 72%);"></div>
      <img src="${theme.image}" alt="${escapeHtml(machine.name)}" loading="lazy" />
      ${badge ? `<span class="machine-code-tag" style="border-color:${theme.accent}99;color:${theme.accent};">${escapeHtml(badge)}</span>` : ""}
      ${options.showHardwareLabel ? `<span class="machine-hw-tag" style="background:${theme.badgeBg};border-color:${theme.accent}66;color:${theme.accent};">${escapeHtml(theme.hardwareLabel)}</span>` : ""}
    </div>`;
}

export function gatewayNoticeHtml() {
  return "";
}

export function supabaseConfigNoticeHtml(supabaseConfigured = true) {
  if (supabaseConfigured) return "";
  return `
    <div class="demo-banner">
      <span class="text-amber fw-bold">SETUP</span>
      <span><strong>Supabase Not Connected</strong> • Add your Project URL and Publishable Key to <span class="mono">pwa/config.json</span> and run <span class="mono">supabase/schema.sql</span>.</span>
    </div>`;
}

export function pillHtml(label, tone = "neutral") {
  return `<span class="pill ${tone}">${escapeHtml(label)}</span>`;
}

export function kvRowHtml(label, value, valueClass = "") {
  return `
    <div class="kv-row">
      <span class="text-sage">${escapeHtml(label)}</span>
      <span class="fw-bold ${valueClass}">${escapeHtml(value)}</span>
    </div>`;
}

export function capitalBarHtml(capitalRatio) {
  const capPct = Math.round(Math.min(100, Math.max(5, capitalRatio * 100)));
  const surplusPct = Math.max(0, 100 - capPct);
  return `
    <div>
      <div class="row-between text-xs mono">
        <span>Capital ${capPct}%</span>
        <span class="text-neon">Projected Surplus ${surplusPct}%</span>
      </div>
      <div class="capital-bar" style="margin-top:6px;">
        <div style="width:${capPct}%;background:rgba(248,250,252,0.88);"></div>
        <div style="width:${surplusPct}%;background:#00FF7F;"></div>
      </div>
    </div>`;
}

export function transactionCardHtml(tx) {
  const credits = ["DEPOSIT", "REVENUE_DISTRIBUTION", "REFERRAL_MARKETING_BONUS", "WITHDRAWAL_REFUND", "ADMIN_BALANCE_CREDIT"];
  const isCredit = credits.includes(tx.type);
  const labels = {
    DEPOSIT: "M-Pesa Deposit",
    MACHINE_PURCHASE: "Machine Purchase",
    REVENUE_DISTRIBUTION: "Verified Distribution",
    WITHDRAWAL_REQUEST: "Withdrawal Hold",
    WITHDRAWAL_PAID: "Withdrawal Paid",
    WITHDRAWAL_REFUND: "Withdrawal Refund",
    REFERRAL_MARKETING_BONUS: "Marketing Referral Bonus",
    ADMIN_BALANCE_CREDIT: "Admin Balance Credit",
    ADMIN_BALANCE_DEBIT: "Admin Balance Adjustment"
  };
  const tone = tx.status === "VERIFIED" || tx.status === "COMPLETED"
    ? "emerald"
    : tx.status === "PENDING"
      ? "amber"
      : "coral";
  return `
    <div class="card">
      <div class="row-between">
        <div style="min-width:0;flex:1;">
          <div class="fw-bold text-sm">${escapeHtml(labels[tx.type] || tx.type)}</div>
          <div class="text-xs text-sage" style="margin-top:2px;">${escapeHtml(tx.description)}</div>
          <div class="text-xs mono text-sage" style="margin-top:4px;opacity:0.8;">
            ${escapeHtml(tx.referenceCode)} • ${escapeHtml(formatDateTime(tx.createdAt))}
          </div>
        </div>
        <div style="text-align:right;">
          <div class="mono fw-bold ${isCredit ? "text-neon" : ""}">
            ${isCredit ? "+" : "-"}${escapeHtml(formatKesCompact(tx.amountKes))}
          </div>
          <div style="margin-top:4px;">${pillHtml(tx.status, tone)}</div>
        </div>
      </div>
    </div>`;
}

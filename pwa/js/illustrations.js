import { escapeHtml, formatDateTime, formatKesCompact } from "./security.js";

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
  const glow = "#00FF7F";
  const mint = "#A7F3D0";
  const emerald = "#10B981";
  let shape = "";

  switch (visualType) {
    case "SOLAR_MICRO_CHARGER":
      shape = `
        <polygon points="34,74 88,42 126,96 72,128" fill="#0F1E17" fill-opacity="0.88" stroke="${glow}" stroke-width="2.6"/>
        <line x1="61" y1="58" x2="99" y2="112" stroke="${mint}" stroke-width="1.8"/>
        <line x1="53" y1="85" x2="107" y2="69" stroke="${mint}" stroke-width="1.8"/>
        <circle cx="118" cy="118" r="14" fill="none" stroke="${glow}" stroke-width="2.5"/>`;
      break;
    case "POS_TELEMETRY_UNIT":
      shape = `
        <rect x="48" y="34" width="64" height="92" rx="10" fill="#0F1E17" stroke="${glow}" stroke-width="2.6"/>
        <rect x="57" y="45" width="46" height="32" rx="5" fill="${glow}" fill-opacity="0.22"/>
        <circle cx="65" cy="95" r="3" fill="${mint}"/><circle cx="80" cy="95" r="3" fill="${mint}"/><circle cx="95" cy="95" r="3" fill="${mint}"/>
        <circle cx="65" cy="110" r="3" fill="${mint}"/><circle cx="80" cy="110" r="3" fill="${mint}"/><circle cx="95" cy="110" r="3" fill="${mint}"/>`;
      break;
    case "EDGE_WIFI_POD":
      shape = `
        <rect x="50" y="96" width="60" height="24" rx="7" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <line x1="80" y1="96" x2="80" y2="58" stroke="${glow}" stroke-width="2.6"/>
        <path d="M62 66 A24 24 0 0 1 98 66" fill="none" stroke="${glow}" stroke-width="2.4"/>
        <path d="M50 54 A38 38 0 0 1 110 54" fill="none" stroke="${mint}" stroke-width="2"/>
        <path d="M38 42 A52 52 0 0 1 122 42" fill="none" stroke="${emerald}" stroke-width="1.8"/>`;
      break;
    case "SMART_WATER_METER":
      shape = `
        <circle cx="80" cy="80" r="44" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <circle cx="80" cy="80" r="34" fill="none" stroke="${emerald}" stroke-width="1.6"/>
        <path d="M80 54 C96 76, 95 102, 80 102 C65 102, 64 76, 80 54 Z" fill="${glow}" fill-opacity="0.22" stroke="${glow}" stroke-width="2.5"/>`;
      break;
    case "AGRI_MILK_CHILLER":
      shape = `
        <rect x="48" y="38" width="64" height="84" rx="18" fill="#0F1E17" stroke="${glow}" stroke-width="2.6"/>
        <line x1="80" y1="54" x2="80" y2="94" stroke="${mint}" stroke-width="2.2"/>
        <line x1="62" y1="64" x2="98" y2="84" stroke="${mint}" stroke-width="2.2"/>
        <line x1="62" y1="84" x2="98" y2="64" stroke="${mint}" stroke-width="2.2"/>
        <line x1="36" y1="104" x2="124" y2="104" stroke="${glow}" stroke-width="2"/>`;
      break;
    case "EV_BATTERY_SWAP":
      shape = `
        <rect x="34" y="40" width="40" height="80" rx="8" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <rect x="86" y="40" width="40" height="80" rx="8" fill="none" stroke="${emerald}" stroke-width="2.6"/>
        <polygon points="56,58 46,80 55,80 50,102 64,76 54,76" fill="${glow}"/>
        <rect x="93" y="58" width="26" height="48" rx="4" fill="${glow}" fill-opacity="0.45"/>`;
      break;
    case "GRAIN_MILLING_HUB":
      shape = `
        <polygon points="44,40 116,40 94,74 66,74" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <circle cx="66" cy="104" r="22" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <circle cx="100" cy="108" r="15" fill="none" stroke="${mint}" stroke-width="2.4"/>`;
      break;
    case "SOLAR_COLD_STORAGE":
      shape = `
        <rect x="34" y="66" width="92" height="54" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <polygon points="32,60 54,36 128,36 112,60" fill="none" stroke="${mint}" stroke-width="2.4"/>
        <line x1="80" y1="66" x2="80" y2="120" stroke="${glow}" stroke-width="2.2"/>
        <circle cx="108" cy="92" r="4" fill="${glow}"/>`;
      break;
    case "TELECOM_MICRO_RELAY":
      shape = `
        <polygon points="80,34 54,122 106,122" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <line x1="66" y1="78" x2="94" y2="78" stroke="${mint}" stroke-width="2"/>
        <line x1="60" y1="100" x2="100" y2="100" stroke="${mint}" stroke-width="2"/>
        <circle cx="80" cy="34" r="7" fill="${glow}"/>`;
      break;
    case "CNC_FABRICATION_UNIT":
      shape = `
        <rect x="34" y="38" width="92" height="82" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <line x1="34" y1="62" x2="126" y2="62" stroke="${mint}" stroke-width="2.6"/>
        <line x1="80" y1="62" x2="80" y2="96" stroke="${glow}" stroke-width="2.6"/>
        <circle cx="80" cy="100" r="5" fill="${glow}"/>
        <rect x="52" y="106" width="56" height="10" fill="${emerald}" fill-opacity="0.45"/>`;
      break;
    case "BIOGAS_MICRO_GRID":
      shape = `
        <path d="M36 82 A34 34 0 0 1 104 82 Z" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <rect x="36" y="82" width="68" height="36" fill="none" stroke="${glow}" stroke-width="2.6"/>
        <circle cx="118" cy="100" r="16" fill="none" stroke="${mint}" stroke-width="2.5"/>`;
      break;
    default:
      shape = `
        <rect x="36" y="38" width="24" height="84" rx="5" fill="none" stroke="${glow}" stroke-width="2.4"/>
        <rect x="68" y="38" width="24" height="84" rx="5" fill="none" stroke="${glow}" stroke-width="2.4"/>
        <rect x="100" y="38" width="24" height="84" rx="5" fill="none" stroke="${glow}" stroke-width="2.4"/>
        <line x1="42" y1="54" x2="54" y2="54" stroke="${mint}" stroke-width="2.2"/>
        <line x1="74" y1="54" x2="86" y2="54" stroke="${glow}" stroke-width="2.2"/>
        <line x1="106" y1="54" x2="118" y2="54" stroke="${mint}" stroke-width="2.2"/>`;
      break;
  }

  return `
    <svg viewBox="0 0 160 160" aria-hidden="true">
      <defs>
        <radialGradient id="aura" cx="50%" cy="54%" r="48%">
          <stop offset="0%" stop-color="#00FF7F" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#00FF7F" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g stroke="#264D3B" stroke-opacity="0.35" stroke-width="1">
        <line x1="40" y1="0" x2="40" y2="160"/><line x1="80" y1="0" x2="80" y2="160"/><line x1="120" y1="0" x2="120" y2="160"/>
        <line x1="0" y1="40" x2="160" y2="40"/><line x1="0" y1="80" x2="160" y2="80"/><line x1="0" y1="120" x2="160" y2="120"/>
      </g>
      <circle cx="80" cy="84" r="64" fill="url(#aura)"/>
      ${shape}
    </svg>`;
}

export function machineArtHtml(machine, widthPx = 112, heightPx = 104, badgeOverride = null) {
  const badge = badgeOverride || machine.code || "";
  return `
    <div class="machine-art" style="width:${widthPx}px;height:${heightPx}px;">
      <img src="${tierImageForKey(machine.tierImageKey)}" alt="${escapeHtml(machine.name)}" />
      ${machineSvgBlueprint(machine.visualType)}
      <span class="machine-code-tag">${escapeHtml(badge)}</span>
    </div>`;
}

export function gatewayNoticeHtml(paymentGatewayConfigured = false) {
  if (paymentGatewayConfigured) return "";
  return `
    <div class="demo-banner">
      <span class="text-amber fw-bold">M-PESA</span>
      <span><strong>M-Pesa: NOT CONFIGURED</strong> • Deposits and payouts are disabled until server-side Safaricom Daraja credentials &amp; webhooks are configured.</span>
    </div>`;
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
  const credits = ["DEPOSIT", "REVENUE_DISTRIBUTION", "REFERRAL_MARKETING_BONUS", "WITHDRAWAL_REFUND"];
  const isCredit = credits.includes(tx.type);
  const labels = {
    DEPOSIT: "M-Pesa Deposit",
    MACHINE_PURCHASE: "Machine Purchase",
    REVENUE_DISTRIBUTION: "Verified Distribution",
    WITHDRAWAL_REQUEST: "Withdrawal Hold",
    WITHDRAWAL_PAID: "Withdrawal Paid",
    WITHDRAWAL_REFUND: "Withdrawal Refund",
    REFERRAL_MARKETING_BONUS: "Marketing Referral Bonus"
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

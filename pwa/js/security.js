const encoder = new TextEncoder();

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function generateSaltHex(byteLength = 16) {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(input) {
  const data = encoder.encode(String(input));
  const hashBuffer = await globalThis.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashPassword(password, saltHex) {
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(saltHex),
      iterations: 12000,
      hash: "SHA-256"
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(derivedBits), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function verifyPassword(password, saltHex, expectedHash) {
  const actual = await hashPassword(password, saltHex);
  if (actual.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeKenyanPhone(raw) {
  const cleaned = String(raw || "").trim().replace(/[\s-]/g, "");
  if (/^\+254[17]\d{8}$/.test(cleaned)) return cleaned;
  if (/^254[17]\d{8}$/.test(cleaned)) return `+${cleaned}`;
  if (/^0[17]\d{8}$/.test(cleaned)) return `+254${cleaned.slice(1)}`;
  return null;
}

export function isValidEmail(email) {
  const trimmed = String(email || "").trim();
  return /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(trimmed);
}

export function generateMemberId() {
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `MX-KE-26-${suffix}`;
}

export function generateReferralCode(fullName) {
  const prefix = String(fullName || "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 4) || "USER";
  const num = Math.floor(100 + Math.random() * 900);
  return `MX-${prefix}${num}`;
}

export function generateId(prefix) {
  const rand = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(6)), (b) =>
    b.toString(16).padStart(2, "0")
  )
    .join("")
    .toUpperCase();
  return `${prefix}_${rand}`;
}

export function formatKes(amount, decimals = 2) {
  const num = Number(amount || 0);
  return `KSh ${num.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}

export function formatKesCompact(amount) {
  const num = Number(amount || 0);
  const decimals = num % 1 === 0 ? 0 : 2;
  return formatKes(num, decimals);
}

export function formatDateTime(ts) {
  return new Date(ts).toLocaleString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function formatDateOnly(ts) {
  return new Date(ts).toLocaleDateString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

export function maskPhone(phone) {
  const p = String(phone || "");
  if (p.length >= 10) return `${p.slice(0, 6)}***${p.slice(-3)}`;
  return p;
}

export function calculateEarningsBreakdown(purchasePriceKes, estimatedTotalPayoutKes, earningDays) {
  const safeDays = Math.max(1, Number(earningDays) || 1);
  const safePrice = Math.max(0, Number(purchasePriceKes) || 0);
  const safeTotal = Math.max(0, Number(estimatedTotalPayoutKes) || 0);
  const projectedSurplusKes = Math.max(0, safeTotal - safePrice);
  const illustrativeDailyDistributionKes = safeTotal / safeDays;
  const capitalPortionRatio = safeTotal > 0 ? Math.min(1, Math.max(0, safePrice / safeTotal)) : 1;
  return {
    capitalKes: safePrice,
    projectedSurplusKes,
    estimatedTotalPayoutKes: safeTotal,
    earningDays: safeDays,
    illustrativeDailyDistributionKes,
    capitalPortionRatio
  };
}

export function parseMpesaInput(rawInput) {
  const raw = String(rawInput || "").trim();
  if (!raw) {
    return { mpesaCode: "", extractedAmountKes: null, rawMessage: "" };
  }

  let amountKes = null;
  const sentAmtMatch =
    raw.match(/\b(?:Ksh|KSh|KES)\.?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:sent|paid|transferred|received)/i) ||
    raw.match(/\b(?:Ksh|KSh|KES)\.?\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (sentAmtMatch) {
    const parsedNum = Number(String(sentAmtMatch[1]).replace(/,/g, ""));
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      amountKes = parsedNum;
    }
  }

  const compactSingle = raw.replace(/\s+/g, "").toUpperCase();
  if (/^[A-Z0-9]{6,20}$/.test(compactSingle) && !/^(CONFIRMED|MPESA|SAFARICOM)$/.test(compactSingle)) {
    return {
      mpesaCode: compactSingle,
      extractedAmountKes: amountKes,
      rawMessage: ""
    };
  }

  let extractedCode = "";
  const confirmedMatch = raw.match(/\b([A-Z0-9]{7,14})[\s.,:-]+Confirmed\b/i);
  if (confirmedMatch) {
    extractedCode = confirmedMatch[1].toUpperCase();
  }

  if (!extractedCode) {
    const labeledMatch = raw.match(/\b(?:code|ref(?:erence)?|transaction\s*(?:id|code|no\.?)?)\s*(?:is|:|#)?\s*([A-Z0-9]{6,20})\b/i);
    if (labeledMatch && !/^(CONFIRMED|IS|FOR|SENT)$/i.test(labeledMatch[1])) {
      extractedCode = labeledMatch[1].toUpperCase();
    }
  }

  if (!extractedCode) {
    const tokens = raw.split(/[^A-Za-z0-9]+/).filter(Boolean);
    const mixedToken = tokens.find((tok) => /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9]{7,14}$/.test(tok));
    if (mixedToken) {
      extractedCode = mixedToken.toUpperCase();
    }
  }

  return {
    mpesaCode: extractedCode,
    extractedAmountKes: amountKes,
    rawMessage: raw.slice(0, 500)
  };
}


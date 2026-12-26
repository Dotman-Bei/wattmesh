// @ts-check
/**
 * wwaw-sealed-arbiter.js — Deterministic sealed-bid Pareto clearing engine,
 * sly_data boundary leak auditor, and Web Crypto SHA-256 + ECDSA P-256 receipt verifier.
 */

export const DIESEL_KG_CO2_PER_KWH = 0.625;

export const PRIVATE_FIELD_REGISTRY = Object.freeze([
  "max_clearing_cents_kwh",
  "critical_feeder_id",
  "utility_budget_cap_usd",
  "member_reserve_cents_kwh",
  "route_schedule_ids",
  "min_soc_floor_pct",
]);

export const PRIVACY_DISCLOSURE_TEXT =
  "Privacy scope: Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (`max_clearing_cents_kwh`, `critical_feeder_id`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`) are enforced as protocol-level `sly_data` compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or `to_upstream`/`from_downstream` allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools.";

/**
 * @typedef {{
 *   originId: string,
 *   providerName: string,
 *   assetType: "solar_battery" | "v2g_fleet",
 *   availableKw: number,
 *   askCentsKwh: number,
 *   carbonKgPerKwh: number,
 *   reserveCentsKwh?: number,
 *   reserveCommitmentSha256?: string,
 *   maxRampPct?: number,
 * }} SealedOffer
 * @typedef {{
 *   costWeight?: number,
 *   carbonWeight?: number,
 *   fairnessWeight?: number,
 * }} ObjectiveWeights
 * @typedef {{
 *   id: string,
 *   label: string,
 *   solarKw: number,
 *   v2gKw: number,
 *   dieselKw: number,
 *   clearedKw: number,
 *   clearingCentsKwh: number,
 *   totalCostUsd: number,
 *   co2AvoidedKg: number,
 *   fairnessScore: number,
 *   withinBuyerCeiling: boolean,
 *   paretoOptimal: boolean,
 *   commitments: string[],
 * }} ClearingCandidate
 * @typedef {{
 *   ok: true,
 *   cleared: ClearingCandidate,
 *   frontier: ClearingCandidate[],
 *   cruseChart: {
 *     id: string,
 *     kind: "chart",
 *     title: string,
 *     chartType: "bar",
 *     labels: string[],
 *     series: Array<{ name: string, values: number[] }>,
 *     summary: string,
 *     unit: string,
 *   },
 *   infeasibleReason: string | null,
 * } | {
 *   ok: false,
 *   reason: string,
 *   field: string,
 *   cleared: null,
 *   frontier: [],
 *   cruseChart: null,
 *   infeasibleReason: string,
 * }} ParetoClearingResult
 * @typedef {{
 *   ok: boolean,
 *   timestamp: string,
 *   direction: "outbound" | "inbound",
 *   targetOrigin: string,
 *   allowedFields: string[],
 *   presentFields: string[],
 *   blockedPrivateFields: string[],
 *   leakedFields: string[],
 *   leakCount: number,
 *   disclosure: string,
 * }} BoundaryAuditResult
 * @typedef {{
 *   publicKeyJwk: JsonWebKey,
 *   keyFingerprint: string,
 *   privateKey: CryptoKey,
 *   publicKey: CryptoKey,
 * }} ReceiptKeyPair
 * @typedef {{
 *   version: 1,
 *   receiptId: string,
 *   issuedAt: string,
 *   algorithm: "ECDSA-P256-SHA256",
 *   settlement: ClearingCandidate,
 *   auditDigestSha256: string,
 *   payloadHashSha256: string,
 *   signatureBase64Url: string,
 *   publicKeyJwk: JsonWebKey,
 *   keyFingerprint: string,
 * }} SignedDispatchReceipt
 * @typedef {{
 *   valid: boolean,
 *   payloadHashMatches: boolean,
 *   signatureValid: boolean,
 *   keyFingerprint: string,
 *   reason: string,
 * }} ReceiptVerification
 */

/**
 * Round to fixed decimal precision deterministically.
 * @param {number} value
 * @param {number} [decimals]
 * @returns {number}
 */
function round(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Normalize objective weights to sum to 1.0.
 * @param {ObjectiveWeights} [weights]
 * @returns {{ costWeight: number, carbonWeight: number, fairnessWeight: number }}
 */
function normalizeWeights(weights = {}) {
  const c = typeof weights.costWeight === "number" && Number.isFinite(weights.costWeight) ? Math.max(0, weights.costWeight) : 0.4;
  const g = typeof weights.carbonWeight === "number" && Number.isFinite(weights.carbonWeight) ? Math.max(0, weights.carbonWeight) : 0.4;
  const f = typeof weights.fairnessWeight === "number" && Number.isFinite(weights.fairnessWeight) ? Math.max(0, weights.fairnessWeight) : 0.2;
  const total = c + g + f;
  if (total <= 0) return { costWeight: 0.4, carbonWeight: 0.4, fairnessWeight: 0.2 };
  return { costWeight: c / total, carbonWeight: g / total, fairnessWeight: f / total };
}

/**
 * Check if candidate `a` Pareto-dominates candidate `b`.
 * Better means: lower dieselKw, lower clearingCentsKwh, higher co2AvoidedKg, higher fairnessScore.
 * @param {ClearingCandidate} a
 * @param {ClearingCandidate} b
 * @returns {boolean}
 */
function dominates(a, b) {
  const noWorse =
    a.dieselKw <= b.dieselKw &&
    a.clearingCentsKwh <= b.clearingCentsKwh &&
    a.co2AvoidedKg >= b.co2AvoidedKg &&
    a.fairnessScore >= b.fairnessScore;
  const strictlyBetter =
    a.dieselKw < b.dieselKw ||
    a.clearingCentsKwh < b.clearingCentsKwh ||
    a.co2AvoidedKg > b.co2AvoidedKg ||
    a.fairnessScore > b.fairnessScore;
  return noWorse && strictlyBetter;
}

/**
 * Deterministic multi-objective sealed-bid Pareto clearing engine.
 * Accepts either public sealed offer envelopes (optional reserveCentsKwh / buyerCeilingCentsKwh)
 * or browser-local sly_data ceiling bounds. Never returns raw reserves or buyer ceilings.
 * @param {{
 *   deficitKw: number,
 *   buyerCeilingCentsKwh?: number,
 *   policyMaxCentsKwh?: number,
 *   zeroDiesel?: boolean,
 *   weights?: ObjectiveWeights,
 *   offers: SealedOffer[],
 * }} input
 * @returns {ParetoClearingResult}
 */
export function clearSealedBids(input) {
  if (!input || typeof input !== "object") {
    return { ok: false, reason: "Input object is required.", field: "input", cleared: null, frontier: [], cruseChart: null, infeasibleReason: "Invalid input." };
  }
  const deficitKw = Number(input.deficitKw);
  if (!Number.isFinite(deficitKw) || deficitKw <= 0 || deficitKw > 10000) {
    return { ok: false, reason: "deficitKw must be a positive number between 1 and 10000.", field: "deficitKw", cleared: null, frontier: [], cruseChart: null, infeasibleReason: "Invalid deficitKw." };
  }
  if (!Array.isArray(input.offers) || input.offers.length === 0) {
    return { ok: false, reason: "At least one peer offer is required.", field: "offers", cleared: null, frontier: [], cruseChart: null, infeasibleReason: "No offers provided." };
  }

  const hasLocalCeiling = typeof input.buyerCeilingCentsKwh === "number" && Number.isFinite(input.buyerCeilingCentsKwh);
  const policyMax = typeof input.policyMaxCentsKwh === "number" && Number.isFinite(input.policyMaxCentsKwh) ? input.policyMaxCentsKwh : 45;
  const effectiveCeiling = hasLocalCeiling ? /** @type {number} */ (input.buyerCeilingCentsKwh) : policyMax;
  if (effectiveCeiling <= 0) {
    return { ok: false, reason: "Clearing ceiling must be positive.", field: "buyerCeilingCentsKwh", cleared: null, frontier: [], cruseChart: null, infeasibleReason: "Invalid ceiling." };
  }

  const zeroDiesel = Boolean(input.zeroDiesel);
  const normWeights = normalizeWeights(input.weights);
  const dieselCentsKwh = 34.0;

  const feasibleOffers = input.offers
    .filter((o) => o && typeof o === "object" && Number.isFinite(o.availableKw) && o.availableKw > 0 && Number.isFinite(o.askCentsKwh))
    .map((o) => ({
      ...o,
      effectiveReserve: typeof o.reserveCentsKwh === "number" && Number.isFinite(o.reserveCentsKwh) ? o.reserveCentsKwh : o.askCentsKwh,
      carbonKgPerKwh: Number.isFinite(o.carbonKgPerKwh) ? Math.max(0, o.carbonKgPerKwh) : 0.04,
    }))
    .filter((o) => o.effectiveReserve <= effectiveCeiling);

  const solarOffer = feasibleOffers.find((o) => o.assetType === "solar_battery") ?? null;
  const v2gOffer = feasibleOffers.find((o) => o.assetType === "v2g_fleet") ?? null;
  const solarCap = solarOffer ? solarOffer.availableKw : 0;
  const v2gCap = v2gOffer ? v2gOffer.availableKw : 0;
  const commitments = feasibleOffers
    .map((o) => o.reserveCommitmentSha256)
    .filter((c) => typeof c === "string")
    .filter((c) => c.length > 0);

  /** @type {Map<string, ClearingCandidate>} */
  const candidateMap = new Map();

  /**
   * @param {number} targetSolar
   * @param {number} targetV2g
   */
  const evaluateSplit = (targetSolar, targetV2g) => {
    const solarKw = round(Math.min(solarCap, Math.max(0, targetSolar)), 1);
    const v2gKw = round(Math.min(v2gCap, Math.max(0, Math.min(targetV2g, deficitKw - solarKw))), 1);
    const clearedKw = round(solarKw + v2gKw, 1);
    const dieselKw = round(Math.max(0, deficitKw - clearedKw), 1);
    const key = `${solarKw}|${v2gKw}|${dieselKw}`;
    if (candidateMap.has(key)) return;

    let weightedAskSum = 0;
    let maxAcceptedReserve = 0;
    let assetCarbonKg = 0;
    if (solarKw > 0 && solarOffer) {
      weightedAskSum += solarKw * solarOffer.askCentsKwh;
      maxAcceptedReserve = Math.max(maxAcceptedReserve, solarOffer.effectiveReserve);
      assetCarbonKg += solarKw * solarOffer.carbonKgPerKwh;
    }
    if (v2gKw > 0 && v2gOffer) {
      weightedAskSum += v2gKw * v2gOffer.askCentsKwh;
      maxAcceptedReserve = Math.max(maxAcceptedReserve, v2gOffer.effectiveReserve);
      assetCarbonKg += v2gKw * v2gOffer.carbonKgPerKwh;
    }

    const weightedAsk = clearedKw > 0 ? weightedAskSum / clearedKw : dieselCentsKwh;
    const boundedPrice = clearedKw > 0
      ? Math.max(maxAcceptedReserve, Math.min(effectiveCeiling, weightedAsk))
      : dieselCentsKwh;
    const clearingCentsKwh = round(boundedPrice, 2);
    const totalCostUsd = round((clearedKw * clearingCentsKwh + dieselKw * dieselCentsKwh) / 100, 2);
    const co2AvoidedKg = round(Math.max(0, clearedKw * DIESEL_KG_CO2_PER_KWH - assetCarbonKg), 2);

    // Fairness measures balanced utilization ratio across available renewable assets (0..100).
    const solarUtil = solarCap > 0 ? solarKw / solarCap : 0;
    const v2gUtil = v2gCap > 0 ? v2gKw / v2gCap : 0;
    const balance = solarCap > 0 && v2gCap > 0 ? 1 - Math.abs(solarUtil - v2gUtil) : 0.7;
    const closure = deficitKw > 0 ? clearedKw / deficitKw : 0;
    const fairnessScore = round((0.6 * balance + 0.4 * closure) * 100, 1);

    const pctSolar = clearedKw > 0 ? Math.round((solarKw / clearedKw) * 100) : 0;
    const pctV2g = clearedKw > 0 ? 100 - pctSolar : 0;
    const label = clearedKw > 0
      ? `${pctSolar}% Solar / ${pctV2g}% V2G${dieselKw > 0 ? ` (+${dieselKw}kW Diesel)` : ""}`
      : `100% Diesel Fallback (${dieselKw}kW)`;

    candidateMap.set(key, {
      id: `split-${Math.round(solarKw)}s-${Math.round(v2gKw)}v`,
      label,
      solarKw,
      v2gKw,
      dieselKw,
      clearedKw,
      clearingCentsKwh,
      totalCostUsd,
      co2AvoidedKg,
      fairnessScore,
      withinBuyerCeiling: clearedKw > 0 ? clearingCentsKwh <= effectiveCeiling : false,
      paretoOptimal: false,
      commitments: [...commitments],
    });
  };

  // Sample 21 ratio steps + exact corner solutions
  for (let step = 0; step <= 20; step++) {
    const solarShare = step / 20;
    const targetSolar = Math.min(solarCap, deficitKw * solarShare);
    const remaining = Math.max(0, deficitKw - targetSolar);
    const targetV2g = Math.min(v2gCap, remaining);
    evaluateSplit(targetSolar, targetV2g);
  }
  evaluateSplit(solarCap, Math.max(0, deficitKw - solarCap));
  evaluateSplit(Math.max(0, deficitKw - v2gCap), v2gCap);
  evaluateSplit(Math.min(solarCap, deficitKw), 0);
  evaluateSplit(0, Math.min(v2gCap, deficitKw));

  const allCandidates = [...candidateMap.values()];
  const frontier = allCandidates
    .filter((cand) => !allCandidates.some((other) => other !== cand && dominates(other, cand)))
    .map((cand) => ({ ...cand, paretoOptimal: true }))
    .sort((a, b) => a.clearingCentsKwh - b.clearingCentsKwh || b.co2AvoidedKg - a.co2AvoidedKg || b.solarKw - a.solarKw);

  const maxPrice = Math.max(...frontier.map((c) => c.clearingCentsKwh), 1);
  const minPrice = Math.min(...frontier.map((c) => c.clearingCentsKwh), 0);
  const maxCo2 = Math.max(...frontier.map((c) => c.co2AvoidedKg), 1);
  const minCo2 = Math.min(...frontier.map((c) => c.co2AvoidedKg), 0);
  const maxFair = Math.max(...frontier.map((c) => c.fairnessScore), 1);
  const minFair = Math.min(...frontier.map((c) => c.fairnessScore), 0);

  const scoreCandidate = (/** @type {ClearingCandidate} */ c) => {
    const normCost = maxPrice > minPrice ? 1 - (c.clearingCentsKwh - minPrice) / (maxPrice - minPrice) : 1;
    const normCarbon = maxCo2 > minCo2 ? (c.co2AvoidedKg - minCo2) / (maxCo2 - minCo2) : 1;
    const normFair = maxFair > minFair ? (c.fairnessScore - minFair) / (maxFair - minFair) : 1;
    const dieselPenalty = zeroDiesel ? (c.dieselKw / deficitKw) * 2.5 : (c.dieselKw / deficitKw) * 0.5;
    return (
      normWeights.costWeight * normCost +
      normWeights.carbonWeight * normCarbon +
      normWeights.fairnessWeight * normFair -
      dieselPenalty
    );
  };

  const ranked = [...frontier].sort((a, b) => {
    const diff = scoreCandidate(b) - scoreCandidate(a);
    if (Math.abs(diff) > 1e-9) return diff;
    if (a.dieselKw !== b.dieselKw) return a.dieselKw - b.dieselKw;
    if (a.clearingCentsKwh !== b.clearingCentsKwh) return a.clearingCentsKwh - b.clearingCentsKwh;
    return b.solarKw - a.solarKw;
  });

  const cleared = ranked[0];
  const chartSlice = frontier.slice(0, 8);
  const cruseChart = {
    id: "pareto-frontier-chart",
    kind: /** @type {const} */ ("chart"),
    title: "Sealed-Bid Pareto Frontier (Clearing Price vs. CO2 Avoided)",
    chartType: /** @type {const} */ ("bar"),
    labels: chartSlice.map((p) => p.label),
    series: [
      { name: "Clearing Price (c/kWh)", values: chartSlice.map((p) => p.clearingCentsKwh) },
      { name: "CO2 Avoided (kg)", values: chartSlice.map((p) => p.co2AvoidedKg) },
    ],
    summary: `Selected ${cleared.label}: ${cleared.clearedKw} kW shaved at ${cleared.clearingCentsKwh} c/kWh, avoiding ${cleared.co2AvoidedKg} kg CO2.`,
    unit: "c/kWh & kg CO2",
  };

  const infeasibleReason =
    cleared.clearedKw === 0
      ? "No peer offers met the active buyer clearing ceiling; diesel peaker fallback required."
      : cleared.dieselKw > 0
        ? `Clean capacity closed ${cleared.clearedKw} kW of ${deficitKw} kW; ${cleared.dieselKw} kW residual remains.`
        : null;

  return {
    ok: true,
    cleared,
    frontier,
    cruseChart,
    infeasibleReason,
  };
}

/**
 * Recursively collect all object keys and string values from a payload for boundary auditing.
 * @param {unknown} value
 * @param {Set<string>} keysOut
 * @param {string[]} textOut
 */
function collectTokens(value, keysOut, textOut) {
  if (value === null || value === undefined) return;
  if (typeof value === "string") {
    textOut.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectTokens(item, keysOut, textOut);
    return;
  }
  if (typeof value === "object") {
    for (const [k, v] of Object.entries(/** @type {Record<string, unknown>} */ (value))) {
      keysOut.add(k);
      collectTokens(v, keysOut, textOut);
    }
  }
}

/**
 * Audit a cross-origin or upstream payload against strict sly_data private compartments.
 * @param {{
 *   direction: "outbound" | "inbound",
 *   targetOrigin: string,
 *   payload: unknown,
 *   allowedFields: readonly string[],
 *   privateFields?: readonly string[],
 * }} input
 * @returns {BoundaryAuditResult}
 */
export function auditBoundary(input) {
  const privateFields = [...(input.privateFields ?? PRIVATE_FIELD_REGISTRY)];
  const allowedFields = [...(input.allowedFields ?? [])];
  /** @type {Set<string>} */
  const presentKeys = new Set();
  /** @type {string[]} */
  const textSegments = [];
  collectTokens(input.payload, presentKeys, textSegments);
  const joinedText = textSegments.join(" ").toLowerCase();

  /** @type {string[]} */
  const leakedFields = [];
  for (const priv of privateFields) {
    const lower = priv.toLowerCase();
    if (presentKeys.has(priv) || joinedText.includes(lower)) {
      leakedFields.push(priv);
    }
  }

  const blockedPrivateFields = privateFields.filter((f) => !leakedFields.includes(f));
  return {
    ok: leakedFields.length === 0,
    timestamp: new Date().toISOString(),
    direction: input.direction,
    targetOrigin: input.targetOrigin,
    allowedFields,
    presentFields: [...presentKeys].sort(),
    blockedPrivateFields,
    leakedFields,
    leakCount: leakedFields.length,
    disclosure: PRIVACY_DISCLOSURE_TEXT,
  };
}

/**
 * Deterministic canonical JSON serialization with recursively sorted object keys.
 * @param {unknown} value
 * @returns {string}
 */
export function canonicalStringify(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(",")}]`;
  }
  const entries = Object.entries(/** @type {Record<string, unknown>} */ (value))
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringify(v)}`).join(",")}}`;
}

/**
 * Encode bytes to base64url string.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
function bytesToBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/**
 * Decode base64url string to bytes.
 * @param {string} b64url
 * @returns {Uint8Array<ArrayBuffer>}
 */
function base64UrlToBytes(b64url) {
  const padded = b64url.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64url.length + 3) % 4);
  const binary = atob(padded);
  const buf = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/**
 * Compute lowercase hex SHA-256 digest via Web Crypto.
 * @param {string} input
 * @param {Crypto} [cryptoImpl]
 * @returns {Promise<string>}
 */
export async function sha256Hex(input, cryptoImpl = globalThis.crypto) {
  const bytes = new TextEncoder().encode(String(input));
  const digest = await cryptoImpl.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Generate an ephemeral browser/Worker ECDSA P-256 key pair for dispatch receipts.
 * @param {Crypto} [cryptoImpl]
 * @returns {Promise<ReceiptKeyPair>}
 */
export async function createReceiptKeyPair(cryptoImpl = globalThis.crypto) {
  const pair = await cryptoImpl.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  const publicKeyJwk = await cryptoImpl.subtle.exportKey("jwk", pair.publicKey);
  const fingerprintFull = await sha256Hex(
    canonicalStringify({ kty: publicKeyJwk.kty, crv: publicKeyJwk.crv, x: publicKeyJwk.x, y: publicKeyJwk.y }),
    cryptoImpl,
  );
  return {
    publicKeyJwk,
    keyFingerprint: fingerprintFull.slice(0, 16),
    privateKey: pair.privateKey,
    publicKey: pair.publicKey,
  };
}

/**
 * Sign a confirmed dispatch settlement using ECDSA P-256 + SHA-256.
 * @param {{
 *   settlement: ClearingCandidate,
 *   auditSummary: Record<string, unknown>,
 *   keyPair: ReceiptKeyPair,
 *   issuedAt?: string,
 *   receiptId?: string,
 *   cryptoImpl?: Crypto,
 * }} input
 * @returns {Promise<SignedDispatchReceipt>}
 */
export async function signDispatchReceipt(input) {
  const cryptoImpl = input.cryptoImpl ?? globalThis.crypto;
  const issuedAt = input.issuedAt ?? new Date().toISOString();
  const auditDigestSha256 = await sha256Hex(canonicalStringify(input.auditSummary), cryptoImpl);
  const body = {
    version: 1,
    issuedAt,
    settlement: input.settlement,
    auditDigestSha256,
  };
  const canonicalBody = canonicalStringify(body);
  const payloadHashSha256 = await sha256Hex(canonicalBody, cryptoImpl);
  const receiptId = input.receiptId ?? `WM-${payloadHashSha256.slice(0, 12).toUpperCase()}`;

  const signatureBuf = await cryptoImpl.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    input.keyPair.privateKey,
    new TextEncoder().encode(canonicalBody),
  );

  return {
    version: 1,
    receiptId,
    issuedAt,
    algorithm: "ECDSA-P256-SHA256",
    settlement: input.settlement,
    auditDigestSha256,
    payloadHashSha256,
    signatureBase64Url: bytesToBase64Url(new Uint8Array(signatureBuf)),
    publicKeyJwk: input.keyPair.publicKeyJwk,
    keyFingerprint: input.keyPair.keyFingerprint,
  };
}

/**
 * Independently verify a SignedDispatchReceipt's SHA-256 hash and ECDSA P-256 signature.
 * @param {SignedDispatchReceipt} receipt
 * @param {Crypto} [cryptoImpl]
 * @returns {Promise<ReceiptVerification>}
 */
export async function verifyDispatchReceipt(receipt, cryptoImpl = globalThis.crypto) {
  if (!receipt || typeof receipt !== "object" || !receipt.publicKeyJwk || !receipt.signatureBase64Url) {
    return {
      valid: false,
      payloadHashMatches: false,
      signatureValid: false,
      keyFingerprint: "",
      reason: "Receipt is missing required cryptographic fields.",
    };
  }
  const canonicalBody = canonicalStringify({
    version: receipt.version,
    issuedAt: receipt.issuedAt,
    settlement: receipt.settlement,
    auditDigestSha256: receipt.auditDigestSha256,
  });
  const expectedHash = await sha256Hex(canonicalBody, cryptoImpl);
  const payloadHashMatches = expectedHash === receipt.payloadHashSha256;

  let signatureValid = false;
  let keyFingerprint = "";
  try {
    const importedKey = await cryptoImpl.subtle.importKey(
      "jwk",
      receipt.publicKeyJwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    const fpFull = await sha256Hex(canonicalStringify({
      kty: receipt.publicKeyJwk.kty,
      crv: receipt.publicKeyJwk.crv,
      x: receipt.publicKeyJwk.x,
      y: receipt.publicKeyJwk.y,
    }), cryptoImpl);
    keyFingerprint = fpFull.slice(0, 16);
    signatureValid = await cryptoImpl.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      importedKey,
      base64UrlToBytes(receipt.signatureBase64Url),
      new TextEncoder().encode(canonicalBody),
    );
  } catch {
    signatureValid = false;
  }

  const valid = payloadHashMatches && signatureValid && keyFingerprint === receipt.keyFingerprint;
  return {
    valid,
    payloadHashMatches,
    signatureValid,
    keyFingerprint,
    reason: valid
      ? "SHA-256 payload digest and ECDSA P-256 signature verified."
      : !payloadHashMatches
        ? "Settlement payload hash mismatch (receipt was altered)."
        : "ECDSA P-256 signature verification failed.",
  };
}
